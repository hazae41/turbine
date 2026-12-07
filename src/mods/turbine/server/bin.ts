/// <reference lib="deno.ns" />

import { Server } from "@/mods/turbine/server/mod.ts";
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

    options.path = arg
  }

  const {
    path = "./data",
    port = 8080
  } = options

  console.log("Starting...")

  const server = await Server.setup(path)

  console.log(`Started server with uuid: ${server.uuid}`)

  Deno.serve({ hostname: "0.0.0.0", port }, async (request) => {
    const response = await server.respond(request)

    response.headers.set("Access-Control-Allow-Origin", "*")
    response.headers.set("Access-Control-Allow-Methods", "*")
    response.headers.set("Access-Control-Allow-Headers", "*")

    return response
  })
}

if (import.meta.main) {
  await main(process.argv.slice(2))
}