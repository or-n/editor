import action.{type Action}
import base.{type Base, type Nav, Nav, Node, hash}
import ffi
import gleam/bool
import gleam/dict
import gleam/list
import gleam/pair
import gleam/result
import gleam/string
import lustre
import lustre/attribute.{attribute, class}
import lustre/effect
import lustre/element/html
import run
import sample
import view_pre.{view_nav}

pub type Mode {
  Navigate
  Modify
  Insert
  Delete
  Name(String)
}

pub fn main() {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}

type Model {
  Model(nav: Nav, base: base.Base, binds: List(#(String, Action)), mode: Mode)
}

fn init(_flags) {
  let binds = action.binds()
  let #(base, final) = sample.not_run()
  let final = final |> pair.second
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
  #(Model(Nav(final, []), base, binds, mode), effect)
}

type Msg {
  Keydown(String)
  Keyup(String)
}

fn update(model: Model, msg) {
  case msg {
    Keyup(x) -> {
      echo { "up: " <> x }
      {
        use action <- result.try(model.binds |> list.key_find(x))
        let model = model |> key_up(action)
        #(model, effect.none()) |> Ok
      }
      |> result.unwrap(#(model, effect.none()))
    }
    Keydown(x) -> {
      echo { "down: " <> x }
      case model.mode {
        Modify -> {
          let node = model.nav.now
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
              let nav = Nav(..model.nav, now: node)
              let terms = model.base.terms |> dict.insert(id, node)
              let base = base.Base(..model.base, terms:)
              let model = Model(..model, nav:, base:)
              #(model, effect.none())
            }
            _ -> {
              use <- bool.guard(string.length(x) != 1, #(model, effect.none()))
              let node = Node(node.tag <> x, node.kids)
              let id = base.hash(node)
              let nav = Nav(..model.nav, now: node)
              let terms = model.base.terms |> dict.insert(id, node)
              let base = base.Base(..model.base, terms:)
              let model = Model(..model, nav:, base:)
              #(model, effect.none())
            }
          }
        }
        Name(name) -> {
          case x {
            "Enter" -> {
              let mode = Navigate
              let id = base.hash(model.nav.now)
              let terms = model.base.terms |> dict.insert(id, model.nav.now)
              let names = model.base.names |> dict.insert(id, name)
              let base = base.Base(terms, names)
              let model = Model(..model, mode:, base:)
              #(model, effect.none())
            }
            "Backspace" -> {
              let name = name |> string.drop_end(1)
              let model = Model(..model, mode: Name(name))
              #(model, effect.none())
            }
            _ -> {
              use <- bool.guard(string.length(x) != 1, #(model, effect.none()))
              let model = Model(..model, mode: Name(name <> x))
              #(model, effect.none())
            }
          }
        }
        _ ->
          case model.binds |> list.key_find(x |> string.lowercase) {
            Ok(action) -> {
              let model = model |> key_down(action)
              #(model, effect.none())
            }
            _ -> #(model, effect.none())
          }
      }
    }
  }
}

fn key_up(model: Model, action) {
  case action, model.mode {
    action.Insert, Insert -> Model(..model, mode: Navigate)
    action.Delete, Delete -> Model(..model, mode: Navigate)
    _, _ -> model
  }
}

fn run(model: Model, insert, delete, navigate) {
  let del_mode = model.mode
  case model.mode {
    Insert -> {
      let #(nav, base, mode) = case insert(model.nav, model.base) {
        Ok(#(nav, base)) -> #(nav, base, Modify)
        Error(_) -> #(model.nav, model.base, model.mode)
      }
      Model(..model, nav:, base:, mode:)
    }
    Delete -> {
      let #(nav, mode) = case delete(model.nav) {
        Ok(nav) -> #(nav, del_mode)
        Error(_) -> #(model.nav, model.mode)
      }
      Model(..model, nav:, mode:)
    }
    Navigate -> {
      let #(nav, base) = case navigate(model.nav, model.base) {
        Ok(new) -> new
        Error(_) -> #(model.nav, model.base)
      }
      Model(..model, nav:, base:)
    }
    _ -> model
  }
}

fn key_down(model: Model, action) {
  let base_down = fn(nav: Nav, base: Base) {
    let id = hash(nav.now)
    use <- bool.guard(base.names |> dict.has_key(id), {
      let names = base.names |> dict.delete(id)
      let base = base.Base(..base, names:)
      Ok(#(nav, base))
    })
    base.down(nav, base)
  }
  case action {
    action.Up -> run(model, base.up_insert, base.up_delete, base.up)
    action.Down -> run(model, base.down_insert, base.down_delete, base_down)
    action.Left -> run(model, base.left_insert, base.left_delete, base.left)
    action.Right -> run(model, base.right_insert, base.right_delete, base.right)
    action.Modify -> Model(..model, mode: Modify)
    action.Insert -> {
      use <- bool.guard(model.mode == Navigate, Model(..model, mode: Insert))
      model
    }
    action.Delete -> {
      use <- bool.guard(model.mode == Navigate, Model(..model, mode: Delete))
      model
    }
    action.Run -> {
      let node = model.nav.now
      case run.run_node(node, model.base, run.default_ctx()) {
        Ok(#(node, base)) -> {
          let nav = Nav(node, model.nav.history)
          Model(..model, nav:, base:)
        }
        Error(msg) -> {
          echo { "couldn't run: " <> msg }
          model
        }
      }
    }
    action.Name -> Model(..model, mode: Name(""))
  }
}

const wallpaper = "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fcdn.wallpapersafari.com%2F12%2F90%2FM67kEJ.jpg&f=1&nofb=1&ipt=b3891a3fb297a81aa3b9df3cae22e7fca14b20385a1cd9f02e7441ea9fdb71fc"

// const wallpaper = "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.hdwallpapers.in%2Fdownload%2Fblack_triangles_4k-HD.jpg&f=1&nofb=1&ipt=bc81f5e756f135f5fdb807f8cab8fd9c4d15df4722172f4f11edec4e7fc8d1d3"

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
  html.div([class("space-x-8")], binds |> list.map(view_bind))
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
            "bg-black/20 backdrop-blur-md rounded-3xl p-16 shadow-lg space-y-8 text-2xl",
            // <> " min-w-[50%]",
          ),
        ],
        [view_nav(model.nav, model.base)],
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
