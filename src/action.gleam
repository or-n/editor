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
}

pub fn binds() {
  let nav = [#("l", Down), #("h", Up), #("k", Left), #("j", Right)]
  let mod = [#("f", Modify), #("Control", Insert), #("Shift", Delete)]
  let extra = [#("Enter", Run)]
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
  }
}
