// Publish from a separate clone and refuse to replace any concurrent remote change.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const git = (cwd,...args) => execFileSync("git",args,{cwd,encoding:"utf8"}).trim();
const root = process.cwd();
const origin = git(root,"remote","get-url","--push","origin");
if (!/^(?:https:\/\/github\.com\/|git@github\.com:)msartaev\/pukoskop(?:\.git)?$/i.test(origin)) {
  throw new Error("Check origin. This script publishes only to msartaev/pukoskop.");
}
const revision = git(root,"rev-parse","--short","HEAD");
if (git(root,"status","--porcelain")) throw new Error("Commit local changes before deploying.");
const folder = mkdtempSync(join(tmpdir(),"pukoskop-"));
try {
  git(root,"clone","--branch","gh-pages","--single-branch","--depth","1",origin,folder);
  for (const entry of readdirSync(folder)) {
    if (entry !== ".git" && entry !== "CNAME") rmSync(join(folder,entry),{recursive:true,force:true});
  }
  cpSync(resolve("dist"), folder, {recursive:true});
  git(folder,"add","--all");
  if (git(folder,"status","--porcelain")) {
    git(folder,"commit","-m","Publish Pukoskop "+revision);
    git(folder,"push","origin","HEAD:gh-pages");
    console.log("Published from "+revision);
  } else console.log("No changes to publish.");
} finally {
  rmSync(folder,{recursive:true,force:true});
}
