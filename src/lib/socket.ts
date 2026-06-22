import { io, Socket } from 'socket.io-client'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000'

let socket: Socket | null = null

export const getSocket = (token: string): Socket => {
  if (!socket) {
    socket = io(WS_URL, {
      auth: { token },
      autoConnect: false,
    })
  } else {
    socket.auth = { token }
  }
  return socket
}

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
