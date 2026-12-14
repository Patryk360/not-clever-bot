"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const rootDirectory = path.join(__dirname, "..");
const ignoredDirectories = new Set([".git", ".idea", ".yarn", "node_modules", "resources"]);
const files = [];

const collectFiles = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (!ignoredDirectories.has(entry.name)) collectFiles(path.join(directory, entry.name));
        } else if (entry.isFile() && entry.name.endsWith(".js")) {
            files.push(path.join(directory, entry.name));
        }
    }
};

collectFiles(rootDirectory);
files.sort();

let failed = 0;
for (const file of files) {
    const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    if (result.status !== 0) {
        failed++;
        console.error(path.relative(rootDirectory, file));
        console.error(result.stderr || result.stdout);
    }
}

if (failed > 0) {
    console.error(`Syntax check failed for ${failed} of ${files.length} files.`);
    process.exit(1);
}

console.log(`Syntax check passed for ${files.length} files.`);
