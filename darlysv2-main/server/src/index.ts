import express from "express";
import cors from "cors";
import path from "path";
import { config } from "./config.js";
import { connectDb } from "./db.js";
import paymentsRouter from "./routes/payments.js";
import authRouter from "./routes/auth.js";
import tenantsRouter from "./routes/tenants.js";
import roomsRouter from "./routes/rooms.js";
import availabilityRouter from "./routes/availability.js";
import bookingsRouter from "./routes/bookings.js";
import transportRouter from "./routes/transport.js";
import contactRouter from "./routes/contact.js";
import surveysRouter from "./routes/surveys.js";
import conciergeRouter from "./routes/concierge.js";
import uploadRouter from "./routes/upload.js";

const app = express();

app.use(
  cors({
    origin: [config.clientUrl, "http://localhost:8080", "http://localhost:5173", "http://localhost:8081"],
    credentials: true,
  }),
);

app.use("/api/payments", paymentsRouter);

app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRouter);
app.use("/api/tenants", tenantsRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/availability", availabilityRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/transport", transportRouter);
app.use("/api/contact", contactRouter);
app.use("/api/surveys", surveysRouter);
app.use("/api/concierge", conciergeRouter);
app.use("/api/upload", uploadRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("SERVER ERROR:", err);
  console.error(err.stack);
  res.status(500).json({ error: err.message || "Internal server error" });
});

async function start() {
  await connectDb();
  app.listen(config.port, () => {
    console.log(`Dar Lys API listening on http://localhost:${config.port}`);
  });
}

start();
