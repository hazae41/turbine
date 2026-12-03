/// <reference lib="deno.ns" />

import { Server } from "@/mods/turbine/server/mod.ts";
import { RpcWorkerClient } from "@hazae41/bobine";
import process from "node:process";

export async function main(args: string[]) {
  const options: {
    path?: string
    port?: number
  } = {}

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]

    if (arg.startsWith("--port=")) {
      options.port = Number(arg.slice("--port=".length))
      continue
    }

    if (arg === "--dev") {
      process.env.NODE_ENV = "development"
      continue
    }

    options.path = arg
  }

  const {
    path = "./data",
    port = 8080
  } = options

  console.log("Starting...")

  const worker = await RpcWorkerClient.spawn(path)

  const server = new Server(worker)

  Deno.serve({ hostname: "0.0.0.0", port }, (request) => server.respond(request))
}

if (import.meta.main) {
  await main(process.argv.slice(2))
}