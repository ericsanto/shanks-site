import http from "node:http";

const request = http.get(
  { hostname: "127.0.0.1", port: Number(process.env.PORT || 9000), path: "/healthz/" },
  (response) => {
    response.resume();
    response.on("end", () => process.exit(response.statusCode === 200 ? 0 : 1));
  },
);
request.on("error", () => process.exit(1));
request.setTimeout(4000, () => request.destroy(new Error("Healthcheck timeout")));
