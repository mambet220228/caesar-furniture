import { cpSync, existsSync, mkdirSync, readdirSync, readlinkSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

if (!existsSync(join(standalone, "server.js"))) {
  throw new Error("Standalone build not found. Run npm run build first.");
}

rmSync(join(standalone, "public"), { recursive: true, force: true });
rmSync(join(standalone, ".next", "static"), { recursive: true, force: true });
rmSync(join(standalone, "data"), { recursive: true, force: true });
cpSync(join(root, "public"), join(standalone, "public"), { recursive: true });
cpSync(join(root, ".next", "static"), join(standalone, ".next", "static"), { recursive: true });

// Next standalone may create symlinks for traced packages. Windows tar cannot
// reliably extract them, so replace every symlink with a real directory copy.
function replaceSymlinks(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      const target = resolve(dirname(fullPath), readlinkSync(fullPath));
      rmSync(fullPath, { force: true });
      cpSync(target, fullPath, { recursive: true, dereference: true });
      console.log(`Replaced symlink: ${fullPath}`);
    } else if (entry.isDirectory()) {
      replaceSymlinks(fullPath);
    }
  }
}

replaceSymlinks(standalone);

const windowsLibsql = join(root, "node_modules", "@libsql", "win32-x64-msvc");
if (existsSync(windowsLibsql)) {
  const destination = join(standalone, "node_modules", "@libsql", "win32-x64-msvc");
  mkdirSync(destination, { recursive: true });
  cpSync(windowsLibsql, destination, { recursive: true, dereference: true });
  console.log("Included Windows libSQL binary.");
}

console.log("Standalone build is ready for offline packaging.");
