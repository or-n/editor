import base.{type Base, type Nav, type Zip}
import gleam/bool
import gleam/dict
import gleam/int
import gleam/list
import gleam/result
import lustre/attribute.{class}
import lustre/element.{type Element, text}
import lustre/element/html
import run

pub const nbsp = "\u{00A0}"

pub const newline = "\u{000A}"

pub type Mode {
  Navigate
  Modify
  Insert
  Delete
  Name(String)
}

fn sep(xs) {
  xs |> list.intersperse(text(nbsp))
}

fn in_parens(xs) {
  let xs = list.flatten([[text("(")], xs, [text(")")]])
  html.span([], xs)
}

fn view_ast(tag, kids, mode, parens, indent) {
  let px = int.to_string(indent * 20) <> "px"
  let indented = fn(x) {
    use <- bool.guard(indent == 0, x)
    html.div([attribute.style("margin-left", px)], [x])
  }
  // let tag_view = case mode {
  //   Modify -> {
  //     let a = html.span([class("text-white")], [text(tag)])
  //     let b = html.span([class("text-red-500 font-bold")], [text("_")])
  //     html.span([class("bg-black/50 rounded-xl")], [a, b])
  //   }
  //   Name(x) -> text("name: " <> x)
  //   _ -> text(tag)
  // }
  // use <- bool.guard(list.is_empty(kids), html.span([], [tag_view]))
  // let xs =
  //   list.flatten([[tag_view], [text("[")], kids |> sep(), [text("]")]])
  // html.span([], xs)
  case run.decode_node(tag, kids) {
    run.Text(x) -> {
      html.span([], [text("text("), x(False, indent), text(")")])
    }
    run.Do(f, args) -> {
      let args = args |> list.map(fn(arg) { arg(False, 0) }) |> in_parens
      let xs = [f(True, 0), args]
      html.span([], xs)
    }
    run.DoR(arg, f, args) -> {
      let args = {
        use <- bool.guard(list.is_empty(args), element.none())
        args |> list.map(fn(arg) { arg(False, 0) }) |> in_parens
      }
      let xs = [arg(False, 0), text(nbsp <> "➤" <> nbsp), f(True, 0), args]
      let r = html.span([], xs)
      use <- bool.guard(parens, in_parens([r]))
      r
    }
    run.With(ids, continue) -> {
      let ids = ids |> list.map(fn(x) { x(False, 0) })
      let ids = html.span([], list.flatten([ids |> sep, [text(":")]]))
      let r = html.div([], [ids, continue(False, 1)])
      use <- bool.guard(parens, in_parens([r]))
      r
    }
    run.Pair(a, b) -> text("pair")
    run.If(cases) -> text("if")
    run.Try(id, cases, continue) -> text("try")
    run.Id(id) -> text(id)
    run.Unknown(tag, kids) -> text("unknown: " <> tag)
  }
  |> indented
}

fn view_tree(hash, base: Base) {
  fn(parens, indent) {
    {
      use <- result.lazy_or(
        base.names
        |> dict.get(hash)
        |> result.map(fn(name) {
          html.span([class("text-green-200")], [text(name)])
        }),
      )
      base.terms
      |> dict.get(hash)
      |> result.map(fn(node: base.Node) {
        let kids = node.kids |> list.map(view_tree(_, base))
        view_ast(node.tag, kids, Navigate, parens, indent)
      })
    }
    |> result.unwrap(text("not found: " <> hash))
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
    fn(parens, indent) { view_ast(zip.tag, kids, Navigate, parens, indent) }
  }
}

pub fn view_nav(nav: Nav, base: Base, mode: Mode) {
  let initial = fn(parens, indent) {
    {
      use name <- result.try(base.names |> dict.get(base.hash(nav.now)))
      html.span([class("bg-black/50 rounded-xl py-2 text-green-200")], [
        text(name),
      ])
      |> Ok
    }
    |> result.unwrap(
      html.span([class("bg-black/50 rounded-xl py-2")], [
        {
          let kids = nav.now.kids |> list.map(view_tree(_, base))
          view_ast(nav.now.tag, kids, mode, parens, indent)
        },
      ]),
    )
  }
  let r = nav.history |> list.fold(initial, view_zip(base))
  r(False, 0)
}
