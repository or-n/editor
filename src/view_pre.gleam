import base.{type Base, type Nav, type Zip}
import gleam/bool
import gleam/dict
import gleam/int
import gleam/list
import gleam/result
import gleam/string
import lustre/attribute.{type Attribute, class}
import lustre/element.{type Element}
import lustre/element/html.{text}
import run

fn name_attrs() {
  [class("text-green-200")]
}

fn select_attrs() {
  [class("bg-black/50")]
}

pub type Render(msg) {
  Text(String)
  Flat(List(Render(msg)))
  Join(List(Render(msg)), Render(msg))
  Parens(Render(msg))
  Brackets(Render(msg))
  Braces(Render(msg))
  Indent(Render(msg), Int)
  Style(Render(msg), List(Attribute(msg)))
}

fn render(r, indent, attrs) {
  case r {
    Text(s) -> {
      let s = string.repeat(" ", indent) <> s
      use <- bool.guard(list.is_empty(attrs), [text(s)])
      [html.span(attrs, [text(s)])]
    }
    Flat(rs) ->
      rs
      |> list.map(render(_, 0, attrs))
      |> list.prepend(render(Text(""), indent, attrs))
      |> list.flatten
    Join(rs, r) -> rs |> list.intersperse(r) |> Flat |> render(indent, attrs)
    Parens(r) -> [Text("("), r, Text(")")] |> Flat |> render(indent, attrs)
    Brackets(r) -> [Text("["), r, Text("]")] |> Flat |> render(indent, attrs)
    Braces(r) -> [Text("{"), r, Text("}")] |> Flat |> render(indent, attrs)
    Indent(r, new) -> render(r, new + indent, attrs)
    Style(r, new_attrs) -> render(r, indent, new_attrs |> list.append(attrs))
  }
}

fn view_ast(tag, kids, parens, indent) {
  case run.decode_node(tag, kids) {
    run.Id(id) -> Text(id)
    run.Do(f, args) -> {
      let args = args |> list.map(fn(arg) { arg(False, 0) })
      let args = args |> Join(Text(",")) |> Parens
      [f(True, 0), args] |> Flat
    }
    run.DoR(arg, f, args) -> {
      let args = {
        use <- bool.guard(list.is_empty(args), Text(""))
        let args = args |> list.map(fn(arg) { arg(False, 0) })
        // use <- bool.guard(list.length(args) <= 1, args |> Flat |> Parens)
        [Text(""), args |> Flat |> Indent(4), Text("")]
        |> Join(Text("\n"))
        |> Parens
      }
      let r = [arg(False, 0), Text(" ➤ "), f(True, 0), args] |> Flat
      use <- bool.guard(
        parens,
        [Text(""), r, Text("")] |> Join(Text("\n")) |> Parens,
      )
      r
    }
    run.With(ids, continue) -> {
      let ids = ids |> list.map(fn(x) { x(False, 0) })
      let ids = ids |> Join(Text(" "))
      use <- bool.guard(parens, {
        let r =
          [ids, Text(":\n"), continue(False, 0) |> Indent(indent + 1)] |> Flat
        [Text(""), r |> Indent(indent + 1), Text("")]
        |> Join(Text("\n"))
        |> Parens
      })
      let r = [ids, Text(":\n"), continue(False, indent)] |> Flat
      r
    }
    run.Pair(a, b) -> {
      let ab = [a(True, 0), b(False, 0)] |> Join(Text(" ")) |> Parens
      let r = [Text(","), ab] |> Flat
      r
    }
    run.If(cases) -> {
      let cases = cases |> list.map(fn(x) { x(True, indent + 1) })
      let cases = list.flatten([[Text("if")], cases, [Text("")]])
      let r = cases |> Join(Text("\n"))
      // use <- bool.guard(parens, Parens(r))
      r
    }
    run.Try(id, cases, continue) -> Text("try")
    run.Text(x) -> [Text("text"), Parens(x(False, 0))] |> Flat
    run.Unknown(tag, kids) -> Text("unknown: " <> tag)
  }
  |> Indent(indent)
}

fn view_tree(hash, base: Base) {
  fn(parens, indent) {
    {
      use <- result.lazy_or(
        base.names
        |> dict.get(hash)
        |> result.map(fn(name) { Text(name) |> Style(name_attrs()) }),
      )
      base.terms
      |> dict.get(hash)
      |> result.map(fn(node: base.Node) {
        let kids = node.kids |> list.map(view_tree(_, base))
        view_ast(node.tag, kids, parens, indent)
      })
    }
    |> result.unwrap(Text("not found: " <> hash))
  }
}

fn view_zip(base: Base) {
  fn(inside, zip: Zip) {
    let kids =
      list.flatten([
        zip.before |> list.map(view_tree(_, base)),
        [inside],
        zip.after |> list.map(view_tree(_, base)),
      ])
    fn(parens, indent) { view_ast(zip.tag, kids, parens, indent) }
  }
}

pub fn view_nav(nav: Nav, base: Base) {
  let initial = fn(parens, indent) {
    {
      use name <- result.try(base.names |> dict.get(base.hash(nav.now)))
      Text(name) |> Style(select_attrs()) |> Style(name_attrs()) |> Ok
    }
    |> result.unwrap({
      let kids = nav.now.kids |> list.map(view_tree(_, base))
      view_ast(nav.now.tag, kids, parens, indent) |> Style(select_attrs())
    })
  }
  let r = nav.history |> list.fold(initial, view_zip(base))
  let r = r(False, 0) |> render(0, [])
  html.pre([], [html.code([], r)])
}
