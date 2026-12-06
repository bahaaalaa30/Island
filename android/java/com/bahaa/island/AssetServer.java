package com.bahaa.island;

import android.content.res.AssetManager;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;

public class AssetServer implements Runnable {
    private final AssetManager assets;
    private final ServerSocket server;
    private Thread thread;

    public AssetServer(AssetManager assets) throws IOException {
        this.assets = assets;
        this.server = bindPreferred();
    }

    /**
     * Bind a stable port when possible: localStorage is scoped to the origin
     * (scheme + host + port), so a fixed port is what keeps the player's
     * progress across launches.
     */
    private static ServerSocket bindPreferred() throws IOException {
        int[] preferred = new int[] { 47123, 47124, 47125 };
        InetAddress loopback = InetAddress.getByName("127.0.0.1");
        for (int port : preferred) {
            try {
                return new ServerSocket(port, 16, loopback);
            } catch (IOException ignored) {
                // port busy, try the next one
            }
        }
        return new ServerSocket(0, 16, loopback);
    }

    public int port() {
        return server.getLocalPort();
    }

    public void start() {
        thread = new Thread(this, "island-assets");
        thread.setDaemon(true);
        thread.start();
    }

    public void stop() {
        try {
            server.close();
        } catch (IOException ignored) {
        }
    }

    @Override
    public void run() {
        while (!server.isClosed()) {
            try {
                Socket socket = server.accept();
                Thread t = new Thread(new Handler(socket), "island-assets-conn");
                t.setDaemon(true);
                t.start();
            } catch (IOException e) {
                break;
            }
        }
    }

    private class Handler implements Runnable {
        private final Socket socket;

        Handler(Socket socket) {
            this.socket = socket;
        }

        @Override
        public void run() {
            try {
                BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), "UTF-8"));
                String requestLine = reader.readLine();
                if (requestLine == null) {
                    return;
                }
                String line;
                while ((line = reader.readLine()) != null && !line.isEmpty()) {
                    // drain headers
                }
                String[] parts = requestLine.split(" ");
                String path = parts.length > 1 ? parts[1] : "/";
                int q = path.indexOf('?');
                if (q >= 0) {
                    path = path.substring(0, q);
                }
                if (path.isEmpty() || path.equals("/")) {
                    path = "/index.html";
                }
                String name = "www" + path;
                byte[] body = null;
                InputStream asset = null;
                try {
                    asset = assets.open(name);
                    body = readAll(asset);
                } catch (IOException e) {
                    body = null;
                } finally {
                    if (asset != null) {
                        try {
                            asset.close();
                        } catch (IOException ignored) {
                        }
                    }
                }
                OutputStream out = socket.getOutputStream();
                if (body == null) {
                    byte[] msg = "not found".getBytes("UTF-8");
                    out.write(("HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\nContent-Length: " + msg.length
                            + "\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
                    out.write(msg);
                } else {
                    out.write(("HTTP/1.1 200 OK\r\nContent-Type: " + contentType(name) + "\r\nContent-Length: "
                            + body.length + "\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
                    out.write(body);
                }
                out.flush();
            } catch (Exception ignored) {
            } finally {
                try {
                    socket.close();
                } catch (IOException ignored) {
                }
            }
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) {
            bos.write(buf, 0, n);
        }
        return bos.toByteArray();
    }

    static String contentType(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".html")) return "text/html; charset=utf-8";
        if (n.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (n.endsWith(".css")) return "text/css; charset=utf-8";
        if (n.endsWith(".webmanifest")) return "application/manifest+json; charset=utf-8";
        if (n.endsWith(".json")) return "application/json; charset=utf-8";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }
}
