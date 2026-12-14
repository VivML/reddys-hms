import { createServer, createConnection } from "node:net";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
function address(port: number) {
  const id = createHash("sha256")
    .update(process.cwd() + ":" + port)
    .digest("hex")
    .slice(0, 20);
  return process.platform === "win32"
    ? "\\\\.\\pipe\\harbor-" + id
    : join(tmpdir(), "harbor-" + id + ".sock");
}
export function listenForStop(port: number) {
  const server = createServer((socket) => {
    socket.setTimeout(2000, () => socket.destroy());
    socket.once("data", (msg) => {
      if (msg.toString() !== "END_TEMPORARY_SHOWCASE") return socket.destroy();
      socket.end("Temporary showcase stopped", () => process.exit(0));
    });
  });
  server.listen(address(port));
}
export function stopShowcase(port: number) {
  const socket = createConnection(address(port));
  socket.on("connect", () => socket.write("END_TEMPORARY_SHOWCASE"));
  socket.on("data", (msg) => console.log(msg.toString()));
  socket.on("error", () => {
    console.error(
      "No running temporary showcase found for this workspace and port.",
    );
    process.exitCode = 1;
  });
}
