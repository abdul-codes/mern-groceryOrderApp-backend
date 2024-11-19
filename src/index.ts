import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import connectDB from "./config/db";
import dotenv from "dotenv";
import "dotenv/config";
import MyUserRoutes from "./routes/MyUserRoutes";
import MyRestaurantRoutes from "./routes/MyRestaurantRoute";
import RestaurantRoute from "./routes/RestaurantRoute";
import { AuthRequest } from "./types";
import OrderRoute from "./routes/OrderRoute";
import compression from "compression"

dotenv.config();

const port = process.env.PORT || 8000
connectDB();

const app = express();
const corsOptions = {
  origin:
    process.env.FRONTEND_URL ||
    "https://mern-groceryorderapp-frontend.onrender.com",
};
app.use(cors(corsOptions));

app.use(compression())
app.use("/api/order/checkout/webhook", express.raw({type: "*/*"}))
app.use(express.json())

 


app.get("/health", async (req: Request, res: Response) => {
  res.send({ message: "Health OK!" });
});

app.use("/api/my/user", MyUserRoutes);
app.use("/api/my/restaurant", MyRestaurantRoutes);
app.use("/api/restaurant", RestaurantRoute);
app.use("/api/order/", OrderRoute);

// app.ts
// app.use((req, res, next) => {
//   console.log(`${req.method} ${req.path}`);
//   next();
// });

// Middleware to log responses
app.use((req: Request, res: Response, next: NextFunction) => {
  const oldSend = res.send;
  res.send = function (data) {
    console.log("Response Body:", data);
    res.send = oldSend;
    return res.send(data);
  };
  next();
});
// Response logging middleware
// app.use((req: Request, res: Response, next: NextFunction) => {
//   // Don't log webhook responses as they might contain sensitive data
//   if (!req.path.includes('/webhook')) {
//     const oldSend = res.send;
//     res.send = function (data) {
//       console.log("Response Body:", data);
//       res.send = oldSend;
//       return res.send(data);
//     };
//   }
//   next();
// });
// error handling middleware
// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(500).json({ error: err.message });
// });

app.listen(port, () => {
  console.log("Server started on port 8000");
});
