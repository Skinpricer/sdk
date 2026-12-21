// Writes python/src/skinpricer/types.py from the TypeScript types in src/types,
// so both clients describe the same request and response shapes.
// Run: node scripts/generate-python-types.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const typesDir = join(root, "src/types");
export const OUTPUT = join(root, "python/src/skinpricer/types.py");

const PY_KEYWORDS = new Set(
  "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(
    " ",
  ),
);
const BUILTIN = { string: "str", number: "float", boolean: "bool" };
const ALIAS_OVERRIDES = {
  // Literal ids plus any other string collapse to str for a type checker.
  KnownMarket: "str",
  AttributeMarket: "str",
  Cents: "int",
  CnyFen: "int",
};

function sourceFiles() {
  const index = readFileSync(join(typesDir, "index.ts"), "utf8");
  return [...index.matchAll(/from "\.\/([\w-]+)"/g)].map((match) => {
    const path = join(typesDir, `${match[1]}.ts`);
    return ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
  });
}

function docOf(node) {
  const docs = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc);
  const text = docs
    .map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? "")
    .join("\n")
    .trim();
  return text.replace(/\{@link ([^}]+)\}/g, "`$1`");
}

const pascal = (value) =>
  value
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");

class Generator {
  constructor(files) {
    this.files = files;
    this.consts = new Map();
    this.interfaces = new Map();
    /** name -> { kind, deps, render() } in source order */
    this.decls = new Map();
    for (const file of files) {
      for (const statement of file.statements) {
        if (ts.isInterfaceDeclaration(statement)) {
          this.interfaces.set(statement.name.text, statement);
        } else if (ts.isVariableStatement(statement)) {
          for (const decl of statement.declarationList.declarations) {
            let init = decl.initializer;
            if (init && ts.isAsExpression(init)) init = init.expression;
            if (init && ts.isArrayLiteralExpression(init)) {
              this.consts.set(
                decl.name.text,
                init.elements.map((element) => element.text),
              );
            }
          }
        }
      }
    }
  }

  /** Converts a type node to a Python annotation, collecting referenced names. */
  type(node, ctx) {
    switch (node.kind) {
      case ts.SyntaxKind.StringKeyword:
      case ts.SyntaxKind.NumberKeyword:
      case ts.SyntaxKind.BooleanKeyword:
        return BUILTIN[node.getText()];
      case ts.SyntaxKind.UnknownKeyword:
      case ts.SyntaxKind.AnyKeyword:
        ctx.imports.add("Any");
        return "Any";
      case ts.SyntaxKind.NullKeyword:
      case ts.SyntaxKind.UndefinedKeyword:
        return "None";
      case ts.SyntaxKind.ParenthesizedType:
        return this.type(node.type, ctx);
      case ts.SyntaxKind.TypeOperator:
        return this.type(node.type, ctx);
      case ts.SyntaxKind.ArrayType:
        return `list[${this.type(node.elementType, ctx)}]`;
      case ts.SyntaxKind.LiteralType: {
        if (node.literal.kind === ts.SyntaxKind.NullKeyword) return "None";
        ctx.imports.add("Literal");
        return `Literal[${this.literal(node.literal)}]`;
      }
      case ts.SyntaxKind.UnionType:
        return this.union(node.types, ctx);
      case ts.SyntaxKind.IntersectionType: {
        // `string & Record<never, never>` keeps literal hints in TypeScript only.
        const parts = node.types.filter(
          (part) => part.getText() !== "Record<never, never>",
        );
        if (parts.length === 1) return this.type(parts[0], ctx);
        throw new Error(`Unsupported intersection: ${node.getText()}`);
      }
      case ts.SyntaxKind.IndexedAccessType: {
        // (typeof CONST)[number]
        const name = node.objectType
          .getText()
          .replace(/^\(?typeof /, "")
          .replace(/\)$/, "");
        const values = this.consts.get(name);
        if (!values) throw new Error(`Unknown const: ${name}`);
        ctx.imports.add("Literal");
        return `Literal[${values.map((value) => JSON.stringify(value)).join(", ")}]`;
      }
      case ts.SyntaxKind.TypeLiteral: {
        const name = `${ctx.owner}${pascal(ctx.prop ?? "Value")}`;
        this.addTypedDict(
          name,
          node.members.map((member) => ({ member, params: ctx.typeParams })),
          [],
          "",
          ctx.file,
        );
        ctx.deps.add(name);
        return name;
      }
      case ts.SyntaxKind.ConditionalType:
        return this.union([node.trueType, node.falseType], ctx);
      case ts.SyntaxKind.TypeReference:
        return this.reference(node, ctx);
      default:
        throw new Error(`Unsupported type: ${node.getText()}`);
    }
  }

  literal(literal) {
    if (ts.isStringLiteral(literal)) return JSON.stringify(literal.text);
    if (literal.kind === ts.SyntaxKind.TrueKeyword) return "True";
    if (literal.kind === ts.SyntaxKind.FalseKeyword) return "False";
    return literal.getText();
  }

  union(types, ctx) {
    const literals = [];
    const others = [];
    let nullable = false;
    for (const member of types) {
      const unwrapped = ts.isParenthesizedTypeNode(member)
        ? member.type
        : member;
      if (
        ts.isLiteralTypeNode(unwrapped) &&
        unwrapped.literal.kind !== ts.SyntaxKind.NullKeyword
      ) {
        literals.push(this.literal(unwrapped.literal));
        continue;
      }
      const converted = this.type(unwrapped, ctx);
      if (converted === "None") nullable = true;
      else if (!others.includes(converted)) others.push(converted);
    }
    const parts = [];
    if (literals.length > 0) {
      ctx.imports.add("Literal");
      parts.push(`Literal[${literals.join(", ")}]`);
    }
    if (others.includes("str")) parts.length = 0;
    parts.push(...others);
    if (nullable) parts.push("None");
    return parts.join(" | ");
  }

  reference(node, ctx) {
    const name = node.typeName.getText();
    const args = node.typeArguments ?? [];
    if (name === "Record") {
      return `dict[${this.type(args[0], ctx)}, ${this.type(args[1], ctx)}]`;
    }
    if (name === "Array" || name === "ReadonlyArray") {
      return `list[${this.type(args[0], ctx)}]`;
    }
    if (name === "Date") {
      ctx.imports.add("datetime");
      return "datetime";
    }
    if (ctx.typeParams?.has(name))
      return this.type(ctx.typeParams.get(name), ctx);
    ctx.deps.add(name);
    return name;
  }

  /** The members of an interface and of every interface it extends, later ones winning. */
  members(declaration, typeArgs = []) {
    const params = new Map();
    (declaration.typeParameters ?? []).forEach((param, index) => {
      params.set(
        param.name.text,
        typeArgs[index] ?? param.default ?? param.constraint,
      );
    });
    const out = new Map();
    for (const clause of declaration.heritageClauses ?? []) {
      for (const base of clause.types) {
        const baseDecl = this.interfaces.get(base.expression.getText());
        if (!baseDecl) throw new Error(`Unknown base: ${base.getText()}`);
        for (const [key, value] of this.members(
          baseDecl,
          base.typeArguments ?? [],
        )) {
          out.set(key, value);
        }
      }
    }
    for (const member of declaration.members) {
      out.set(member.name.getText().replace(/^"|"$/g, ""), { member, params });
    }
    return out;
  }

  addTypedDict(name, members, typeParamsList, doc, file) {
    const fields = [];
    const ctx = { imports: new Set(), deps: new Set(), owner: name, file };
    for (const { member, params } of members) {
      if (!ts.isPropertySignature(member)) {
        throw new Error(`Unsupported member in ${name}: ${member.getText()}`);
      }
      const key = member.name.getText().replace(/^"|"$/g, "");
      ctx.prop = key;
      ctx.typeParams = params;
      let annotation = this.type(member.type, ctx);
      if (member.questionToken) {
        ctx.imports.add("NotRequired");
        annotation = `NotRequired[${annotation}]`;
      }
      fields.push({ key, annotation, doc: docOf(member) });
    }
    ctx.imports.add("TypedDict");
    this.decls.set(name, {
      deps: ctx.deps,
      imports: ctx.imports,
      render: () => renderTypedDict(name, fields, doc),
    });
  }

  run() {
    for (const file of this.files) {
      for (const statement of file.statements) {
        if (ts.isInterfaceDeclaration(statement)) {
          const name = statement.name.text;
          const members = [...this.members(statement).values()];
          this.addTypedDict(name, members, [], docOf(statement), file);
        } else if (ts.isTypeAliasDeclaration(statement)) {
          this.alias(statement, file);
        } else if (ts.isVariableStatement(statement)) {
          for (const decl of statement.declarationList.declarations) {
            const values = this.consts.get(decl.name.text);
            if (!values) continue;
            const doc = docOf(statement);
            this.decls.set(decl.name.text, {
              deps: new Set(),
              imports: new Set(),
              render: () =>
                `${comment(doc)}${decl.name.text}: tuple[str, ...] = (\n${values
                  .map((value) => `    ${JSON.stringify(value)},\n`)
                  .join("")})`,
            });
          }
        }
      }
    }
  }

  alias(statement, file) {
    const name = statement.name.text;
    const doc = docOf(statement);
    const ctx = { imports: new Set(), deps: new Set(), owner: name, file };
    const node = statement.type;
    if (
      ts.isIntersectionTypeNode(node) &&
      node.types.length === 2 &&
      ts.isTypeReferenceNode(node.types[0])
    ) {
      // Base & (A | B | ...): one TypedDict per variant, named after its discriminant.
      const baseDecl = this.interfaces.get(node.types[0].typeName.getText());
      const variants = (
        ts.isParenthesizedTypeNode(node.types[1])
          ? node.types[1].type
          : node.types[1]
      ).types;
      const names = variants.map((variant) => {
        const discriminant = variant.members.find((member) =>
          member.type && ts.isUnionTypeNode(member.type)
            ? ts.isLiteralTypeNode(member.type.types[0])
            : ts.isLiteralTypeNode(member.type),
        );
        const literal = ts.isUnionTypeNode(discriminant.type)
          ? discriminant.type.types[0].literal.text
          : discriminant.type.literal.text;
        const variantName = `${name}${pascal(literal)}`;
        const members = [
          ...this.members(baseDecl).values(),
          ...variant.members.map((member) => ({ member, params: new Map() })),
        ];
        this.addTypedDict(variantName, members, [], doc, file);
        return variantName;
      });
      names.forEach((variantName) => ctx.deps.add(variantName));
      this.decls.set(name, {
        deps: ctx.deps,
        imports: new Set(["TypeAlias"]),
        render: () =>
          `${comment(doc)}${name}: TypeAlias = ${names.join(" | ")}`,
      });
      return;
    }
    if (statement.typeParameters) {
      ctx.typeParams = new Map(
        statement.typeParameters.map((param) => [
          param.name.text,
          param.constraint,
        ]),
      );
    }
    const value = ALIAS_OVERRIDES[name] ?? this.type(node, ctx);
    ctx.imports.add("TypeAlias");
    this.decls.set(name, {
      deps: ctx.deps,
      imports: ctx.imports,
      render: () => `${comment(doc)}${name}: TypeAlias = ${value}`,
    });
  }
}

function comment(doc, indent = "") {
  if (!doc) return "";
  return `${doc
    .split("\n")
    .map((line) => `${indent}# ${line}`.trimEnd())
    .join("\n")}\n`;
}

function renderTypedDict(name, fields, doc) {
  const functional = fields.some(
    (field) => PY_KEYWORDS.has(field.key) || !/^[A-Za-z_]\w*$/.test(field.key),
  );
  if (functional) {
    const body = fields
      .map(
        (field) =>
          `${comment(field.doc, "        ")}        ${JSON.stringify(field.key)}: ${field.annotation},\n`,
      )
      .join("");
    return `${comment(doc)}${name} = TypedDict(\n    ${JSON.stringify(name)},\n    {\n${body}    },\n)`;
  }
  const docstring = doc ? `    """${doc.replace(/\n/g, "\n    ")}"""\n\n` : "";
  const body = fields
    .map(
      (field) =>
        `${comment(field.doc, "    ")}    ${field.key}: ${field.annotation}\n`,
    )
    .join("");
  return `class ${name}(TypedDict):\n${docstring}${body || "    pass\n"}`.trimEnd();
}

/** Orders declarations so each name is defined before a runtime expression uses it. */
function ordered(decls) {
  const out = [];
  const state = new Map();
  const visit = (name) => {
    if (state.get(name) === "done" || !decls.has(name)) return;
    if (state.get(name) === "visiting")
      throw new Error(`Type cycle at ${name}`);
    state.set(name, "visiting");
    for (const dep of decls.get(name).deps) visit(dep);
    state.set(name, "done");
    out.push(name);
  };
  for (const name of decls.keys()) visit(name);
  return out;
}

export function generate() {
  const generator = new Generator(sourceFiles());
  generator.run();
  const names = ordered(generator.decls);
  const imports = new Set();
  for (const name of names) {
    for (const entry of generator.decls.get(name).imports) imports.add(entry);
  }
  const typing = ["Any", "Literal", "TypeAlias"].filter((entry) =>
    imports.has(entry),
  );
  const extensions = ["NotRequired", "TypedDict"].filter((entry) =>
    imports.has(entry),
  );
  const header = [
    "# Generated from src/types by scripts/generate-python-types.mjs. Do not edit.",
    "from __future__ import annotations",
    "",
    ...(imports.has("datetime") ? ["from datetime import datetime"] : []),
    `from typing import ${typing.join(", ")}`,
    "",
    `from typing_extensions import ${extensions.join(", ")}`,
  ].join("\n");
  const body = names
    .map((name) => generator.decls.get(name).render())
    .join("\n\n\n");
  return `${header}\n\n\n${body}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUTPUT, generate());
}
