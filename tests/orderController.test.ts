import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockOrder, mockRestaurant, mockConstructEvent, mockSessionsCreate } = vi.hoisted(() => ({
  mockOrder: { findById: vi.fn(), find: vi.fn() },
  mockRestaurant: { findById: vi.fn() },
  mockConstructEvent: vi.fn(),
  mockSessionsCreate: vi.fn(),
}));

vi.mock("stripe", () => ({
  default: class Stripe {
    webhooks = { constructEvent: mockConstructEvent };
    checkout = { sessions: { create: mockSessionsCreate } };
  },
}));
vi.mock("../src/models/order", () => ({ default: mockOrder }));
vi.mock("../src/models/restaurant", () => ({ default: mockRestaurant }));

import OrderController from "../src/controllers/OrderController";

const createRes = () => {
  const res: any = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.send = vi.fn(() => res);
  return res;
};

let consoleLogSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.clearAllMocks();
  consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  consoleLogSpy.mockRestore();
});

describe("stripewebhookHandler", () => {
  it("verifies the signature and marks the order paid", async () => {
    const order: any = { status: "placed", totalAmount: 0, save: vi.fn(async () => order) };
    mockOrder.findById.mockResolvedValue(order);
    mockConstructEvent.mockReturnValue({
      type: "checkout.session.completed",
      data: { object: { metadata: { orderId: "order123" }, amount_total: 4500 } },
    });

    const req: any = {
      body: Buffer.from("raw-stripe-payload"),
      headers: { "stripe-signature": "sig_test" },
    };
    const res = createRes();

    await OrderController.stripewebhookHandler(req, res);

    expect(mockConstructEvent).toHaveBeenCalledWith(
      req.body,
      "sig_test",
      "whsec_test_secret"
    );
    expect(mockOrder.findById).toHaveBeenCalledWith("order123");
    expect(order.status).toBe("paid");
    expect(order.totalAmount).toBe(4500);
    expect(order.save).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith({ received: true });
  });

  it("rejects a webhook with an invalid signature", async () => {
    mockConstructEvent.mockImplementation(() => {
      throw new Error("No signatures found matching the expected signature");
    });

    const req: any = {
      body: Buffer.from("raw-stripe-payload"),
      headers: { "stripe-signature": "bad_sig" },
    };
    const res = createRes();

    await OrderController.stripewebhookHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.send).toHaveBeenCalledWith(
      expect.stringContaining("Webhook error")
    );
    expect(mockOrder.findById).not.toHaveBeenCalled();
    expect(mockOrder.findById).not.toHaveBeenCalled();
  });

  it("acknowledges unrelated Stripe events without touching orders", async () => {
    mockConstructEvent.mockReturnValue({
      type: "payment_intent.created",
      data: { object: {} },
    });

    const req: any = { body: Buffer.from("payload"), headers: { "stripe-signature": "sig" } };
    const res = createRes();

    await OrderController.stripewebhookHandler(req, res);

    expect(mockOrder.findById).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ received: true });
  });

  it("returns 404 when the order referenced by the session does not exist", async () => {
    mockOrder.findById.mockResolvedValue(null);
    mockConstructEvent.mockReturnValue({
      type: "checkout.session.completed",
      data: { object: { metadata: { orderId: "missing" }, amount_total: 1000 } },
    });

    const req: any = { body: Buffer.from("payload"), headers: { "stripe-signature": "sig" } };
    const res = createRes();

    await OrderController.stripewebhookHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Order not found" });
  });
});
