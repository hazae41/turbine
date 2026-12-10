import { debug } from "@/libs/debug/mod.ts";
import { RpcWorkerClient } from "@hazae41/bobine";
import { RpcErr, RpcError, RpcInvalidParamsError, RpcMethodNotFoundError, RpcOk, RpcRequestInit } from "@hazae41/jsonrpc";
import { Mutex } from "@hazae41/mutex";
import { Packed } from "@hazae41/webpack";

/**
 * Translates HTTP or WebSocket into JSON-RPC
 */
export class Server {

  constructor(
    readonly serv: RpcServer
  ) { }

  static async setup(path: string) {
    return new Server(await RpcServer.setup(path))
  }

  get path() {
    return this.serv.path
  }

  get uuid() {
    return this.serv.uuid
  }

  async respond(request: Request) {
    try {
      debug("->", request)

      const response = await this.#route(request)

      debug("<-", response)

      return response
    } catch (error: unknown) {
      const response = new Response(null, { status: 500 })

      debug("<-", error)

      return response
    }
  }

  async #route(request: Request) {
    if (request.headers.get("Upgrade") === "websocket")
      return this.#upgrade(request)

    if (request.method === "OPTIONS")
      return new Response(null, { status: 204 })

    if (request.method === "GET")
      return new Response("Yes it works")

    if (request.method !== "POST")
      return new Response(null, { status: 405 })

    const data = await request.json().catch(() => null)

    if (data == null)
      return new Response(null, { status: 400 })
    if (typeof data !== "object")
      return new Response(null, { status: 400 })

    return Response.json(await this.serv.respond(data))
  }

  #upgrade(request: Request) {
    const { socket, response } = Deno.upgradeWebSocket(request)

    socket.addEventListener("message", async (event) => {
      socket.send(JSON.stringify(await this.serv.respond(JSON.parse(event.data))))
    }, { passive: true })

    return response
  }

}

/**
 * Converts hex to raw and checks efforts
 */
export class RpcServer {

  readonly seens = new Set<string>()
  readonly mutex = new Mutex(undefined)

  constructor(
    readonly uuid: string,
    readonly path: string,
    readonly work: RpcWorkerClient
  ) { }

  static async setup(path: string) {
    const work = await RpcWorkerClient.spawn(path)

    const uuid = await work.request<string>({ method: "bob_uuid" })

    return new RpcServer(uuid, path, work)
  }

  async respond(request: RpcRequestInit) {
    try {
      debug("->", request)

      const result = await this.#route(request)

      debug("<-", result)

      return new RpcOk(request.id, result)
    } catch (cause: unknown) {
      const error = RpcError.rewrap(cause)

      debug("<-", cause)

      return new RpcErr(request.id, error)
    }
  }

  async #route(request: RpcRequestInit) {
    if (request.method === "bob_uuid") {
      const _ = request.params

      // NOOP

      return this.uuid
    }

    if (request.method === "bob_create") {
      const [codeAsHex, saltAsHex, effortAsHex] = request.params as [string, string, string]

      if (typeof codeAsHex !== "string")
        throw new RpcInvalidParamsError()

      const code = Uint8Array.fromHex(codeAsHex)

      if (typeof saltAsHex !== "string")
        throw new RpcInvalidParamsError()

      const salt = Uint8Array.fromHex(saltAsHex)

      if (typeof effortAsHex !== "string")
        throw new RpcInvalidParamsError()
      if (effortAsHex.length !== 64)
        throw new RpcInvalidParamsError()
      if (this.seens.has(effortAsHex))
        throw new RpcInvalidParamsError()

      const effort = Uint8Array.fromHex(effortAsHex)

      using _ = await this.mutex.lockOrWait()

      this.seens.add(effortAsHex)

      const proven = new Uint8Array(await crypto.subtle.digest("SHA-256", effort))
      const target = (2n ** 256n) / BigInt("0x" + proven.toHex())

      if (target < (code.length + salt.length))
        throw new RpcError(-32002, "Payment required")

      return await this.work.create(code, salt)
    }

    if (request.method === "bob_execute") {
      const [module, method, paramsAsHex, effortAsHex] = request.params as [string, string, string, string]

      if (typeof module !== "string")
        throw new RpcInvalidParamsError()
      if (typeof method !== "string")
        throw new RpcInvalidParamsError()

      if (typeof paramsAsHex !== "string")
        throw new RpcInvalidParamsError()

      const paramsAsRaw = Uint8Array.fromHex(paramsAsHex)
      const paramsAsRef = Packed.decode(paramsAsRaw) as unknown[]

      if (typeof effortAsHex !== "string")
        throw new RpcInvalidParamsError()
      if (effortAsHex.length !== 64)
        throw new RpcInvalidParamsError()
      if (this.seens.has(effortAsHex))
        throw new RpcInvalidParamsError()

      const effortAsRaw = Uint8Array.fromHex(effortAsHex)

      using _ = await this.mutex.lockOrWait()

      this.seens.add(effortAsHex)

      const proven = new Uint8Array(await crypto.subtle.digest("SHA-256", effortAsRaw))
      const target = (2n ** 256n) / BigInt("0x" + proven.toHex())

      const result = await this.work.execute(module, method, paramsAsRef, target)

      return Packed.encode(result).toHex()
    }

    if (request.method === "bob_simulate") {
      const [module, method, paramsAsHex, effortAsHex] = request.params as [string, string, string, string]

      if (typeof module !== "string")
        throw new RpcInvalidParamsError()
      if (typeof method !== "string")
        throw new RpcInvalidParamsError()

      if (typeof paramsAsHex !== "string")
        throw new RpcInvalidParamsError()

      const paramsAsRaw = Uint8Array.fromHex(paramsAsHex)
      const paramsAsRef = Packed.decode(paramsAsRaw) as unknown[]

      if (typeof effortAsHex !== "string")
        throw new RpcInvalidParamsError()
      if (effortAsHex.length !== 64)
        throw new RpcInvalidParamsError()
      if (this.seens.has(effortAsHex))
        throw new RpcInvalidParamsError()

      const effortAsRaw = Uint8Array.fromHex(effortAsHex)

      using _ = await this.mutex.lockOrWait()

      this.seens.add(effortAsHex)

      const proven = new Uint8Array(await crypto.subtle.digest("SHA-256", effortAsRaw))
      const target = (2n ** 256n) / BigInt("0x" + proven.toHex())

      const result = await this.work.simulate(module, method, paramsAsRef, target)

      return Packed.encode(result).toHex()
    }

    throw new RpcMethodNotFoundError()
  }

}