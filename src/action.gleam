import gleam/list

pub type Action {
  Up
  Down
  Left
  Right
  Insert
  Delete
  Run
  Modify
  Name
}

pub fn binds() {
  let nav = [#("l", Down), #("h", Up), #("k", Left), #("j", Right)]
  let mod = [#("f", Modify), #("a", Insert), #("q", Delete)]
  let extra = [#("enter", Run), #("n", Name)]
  list.flatten([nav, mod, extra])
}

pub fn str(action) {
  case action {
    Up -> "up"
    Down -> "down"
    Left -> "left"
    Right -> "right"
    Insert -> "insert"
    Delete -> "delete"
    Run -> "run"
    Modify -> "modify"
    Name -> "name"
  }
}
