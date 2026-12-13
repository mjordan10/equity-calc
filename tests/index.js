// Entry point so that `node --test tests/` works on Node 22, which treats a
// directory argument as a module path. It loads every test file in this folder.
import "./calc.test.mjs";
