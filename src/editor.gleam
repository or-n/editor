import action.{type Action}
import base.{type Base, type Nav, type Zip, Nav, Node, hash}
import ffi
import gleam/dict
import gleam/list
import gleam/pair
import gleam/result
import gleam/string
import lustre
import lustre/attribute.{attribute, class}
import lustre/effect
import lustre/element/html
import lustre/event
import run

pub fn main() {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}

type Model {
  Model(nav: Nav, base: base.Base, binds: List(#(String, Action)), mode: Mode)
}

type Mode {
  Navigate
  Modify
  Insert
  Delete
}

fn sep(xs) {
  xs |> list.intersperse(html.text(nbsp))
}

fn def(tag, kids) {
  let node = Node(tag, kids |> list.map(pair.first))
  #(hash(node), node)
}

fn sample() {
  let add = def("+", [])
  let a = def("21", [])
  let b = def("37", [])
  let final = def("do", [add, a, b])
  let terms = [add, a, b, final]
  let names =
    [#(a, "a"), #(b, "b")]
    |> list.map(pair.map_first(_, pair.first))
  let base = base.Base(dict.from_list(terms), dict.from_list(names))
  #(base, final |> pair.first)
}

fn nav(id, base: Base) {
  let node = base.terms |> dict.get(id) |> result.unwrap(Node("unfound", []))
  Nav(#(id, node), [])
}

fn init(_flags) {
  let binds = action.binds()
  let #(base, id_final) = sample()
  let keydown =
    effect.from(fn(dispatch) {
      ffi.subscribe_keydown(fn(key) { dispatch(Keydown(key)) })
    })
  let keyup =
    effect.from(fn(dispatch) {
      ffi.subscribe_keyup(fn(key) { dispatch(Keyup(key)) })
    })
  let effect = effect.batch([keydown, keyup])
  let mode = Navigate
  #(Model(nav(id_final, base), base, binds, mode), effect)
}

type Msg {
  Keydown(String)
  Keyup(String)
}

fn update(model: Model, msg) {
  case msg {
    Keyup(x) -> {
      echo { "up: " <> x }
      case model.binds |> list.key_find(x) {
        Ok(action) -> {
          let model = model |> up(action)
          #(model, effect.none())
        }
        _ -> #(model, effect.none())
      }
    }
    Keydown(x) -> {
      echo { "down: " <> x }
      case model.mode {
        Modify -> {
          let #(hash, node) = model.nav.now
          case x {
            "Enter" -> {
              let mode = Navigate
              let model = Model(..model, mode:)
              #(model, effect.none())
            }
            "Backspace" -> {
              let tag = node.tag |> string.drop_end(1)
              let node = Node(tag, node.kids)
              let id = base.hash(node)
              let now = #(id, node)
              let nav = Nav(..model.nav, now:)
              let terms = model.base.terms |> dict.insert(id, node)
              let base = base.Base(..model.base, terms:)
              let model = Model(..model, nav:, base:)
              #(model, effect.none())
            }
            _ -> {
              case string.length(x) == 1 {
                True -> {
                  let node = Node(node.tag <> x, node.kids)
                  let id = base.hash(node)
                  let now = #(id, node)
                  let nav = Nav(..model.nav, now:)
                  let terms = model.base.terms |> dict.insert(id, node)
                  let base = base.Base(..model.base, terms:)
                  let model = Model(..model, nav:, base:)
                  #(model, effect.none())
                }
                _ -> #(model, effect.none())
              }
            }
          }
        }
        _ ->
          case model.binds |> list.key_find(x) {
            Ok(action) -> {
              let model = model |> down(action)
              #(model, effect.none())
            }
            _ -> #(model, effect.none())
          }
      }
    }
  }
}

fn up(model: Model, action) {
  case action {
    action.Insert -> Model(..model, mode: Navigate)
    action.Delete -> Model(..model, mode: Navigate)
    _ -> model
  }
}

fn down(model: Model, action) {
  case action {
    action.Down -> {
      case model.mode {
        Insert -> {
          let #(nav, base) = base.down_insert(model.nav, model.base)
          Model(..model, nav:, base:)
        }
        _ -> {
          let nav = base.down(model.nav, model.base)
          Model(..model, nav:)
        }
      }
    }
    action.Up -> {
      case model.mode {
        Insert -> {
          let #(nav, base) = base.up_insert(model.nav, model.base)
          Model(..model, nav:, base:)
        }
        _ -> {
          let nav = base.up(model.nav, model.base)
          Model(..model, nav:)
        }
      }
    }
    action.Left -> {
      case model.mode {
        Insert -> {
          let #(nav, base) = base.left_insert(model.nav, model.base)
          Model(..model, nav:, base:)
        }
        _ -> {
          let nav = base.left(model.nav, model.base)
          Model(..model, nav:)
        }
      }
    }
    action.Right -> {
      case model.mode {
        Insert -> {
          let #(nav, base) = base.right_insert(model.nav, model.base)
          Model(..model, nav:, base:)
        }
        _ -> {
          let nav = base.right(model.nav, model.base)
          Model(..model, nav:)
        }
      }
    }
    action.Modify -> Model(..model, mode: Modify)
    action.Insert -> Model(..model, mode: Insert)
    action.Delete -> Model(..model, mode: Delete)
    action.Run -> {
      let #(hash, node) = model.nav.now
      case run.run_node(node, model.base, dict.from_list([])) {
        Ok(node) -> {
          let id = base.hash(node)
          let nav = Nav(#(id, node), model.nav.history)
          let terms = model.base.terms |> dict.insert(id, node)
          let base = base.Base(..model.base, terms:)
          Model(..model, nav:, base:)
        }
        Error(msg) -> {
          echo { "couldn't run: " <> msg }
          model
        }
      }
    }
  }
}

const nbsp = "\u{00A0}"

const wallpaper = "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fcdn.wallpapersafari.com%2F12%2F90%2FM67kEJ.jpg&f=1&nofb=1&ipt=b3891a3fb297a81aa3b9df3cae22e7fca14b20385a1cd9f02e7441ea9fdb71fc"

fn view_ast(tag, kids, mode) {
  let tag_view = case mode {
    Navigate -> html.text(tag)
    Modify -> {
      let a = html.span([class("text-white")], [html.text(tag)])
      let b = html.span([class("text-red-500 font-bold")], [html.text("_")])
      html.span([class("bg-black/50 rounded-xl")], [a, b])
    }
    Insert -> html.text("insert")
    Delete -> html.text("delete")
  }
  let xs = case list.is_empty(kids) {
    True -> [tag_view]
    _ ->
      list.flatten([
        [tag_view],
        [html.text("[")],
        kids |> sep(),
        [html.text("]")],
      ])
  }
  html.span([], xs)
}

fn view_tree_result(hash, base: Base) {
  use <- result.lazy_or(
    base.names
    |> dict.get(hash)
    |> result.map(fn(name) {
      html.span([class("text-green-200")], [html.text(name)])
    }),
  )
  base.terms
  |> dict.get(hash)
  |> result.map(fn(node) {
    view_ast(node.tag, node.kids |> list.map(view_tree(_, base)), Navigate)
  })
}

fn view_tree(hash, base) {
  view_tree_result(hash, base) |> result.unwrap(html.text("not found"))
}

fn view_zip(base: Base) {
  fn(inside, zip: #(base.Hash, Zip)) {
    let #(_hash, zip) = zip
    let kids =
      list.flatten([
        zip.before |> list.map(view_tree(_, base)),
        [inside],
        zip.after |> list.map(view_tree(_, base)),
      ])
    view_ast(zip.tag, kids, Navigate)
  }
}

fn view_nav(nav: Nav, base: Base, mode: Mode) {
  let #(hash, node) = nav.now
  // let i =
  //   html.span([class("bg-black/50 rounded-xl py-2")], [view_tree(hash, base)])
  let i =
    html.span([class("bg-black/50 rounded-xl py-2")], [
      view_ast(node.tag, node.kids |> list.map(view_tree(_, base)), mode),
    ])
  nav.history |> list.fold(i, view_zip(base))
}

fn view_bind(bind) {
  let #(key, action) = bind
  html.span([], [
    html.text(action.str(action)),
    html.span([class("bg-black/50 p-2 ml-2")], [
      html.text(key |> string.capitalise),
    ]),
  ])
}

fn view_binds(binds) {
  let binds = binds |> list.map(view_bind)
  html.div([class("space-x-8")], binds)
}

fn view(model: Model) {
  html.div(
    [
      class(
        "flex flex-col items-center justify-center min-h-screen bg-cover bg-center",
      ),
      attribute("style", "background-image: url('" <> wallpaper <> "')"),
    ],
    [
      html.div(
        [
          class(
            "bg-black/20 backdrop-blur-sm rounded-2xl p-16 shadow-lg space-y-8 text-2xl",
          ),
        ],
        [view_nav(model.nav, model.base, model.mode)],
      ),
      html.footer(
        [
          class(
            "bg-black/30 backdrop-blur-sm p-4 flex justify-center"
            <> " fixed bottom-0 left-0 right-0",
          ),
        ],
        [view_binds(model.binds)],
      ),
    ],
  )
}
