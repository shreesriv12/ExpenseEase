import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";

const prisma = {
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock("../src/config/prisma.js", () => ({ prisma }));
const auth = await import("../src/controllers/auth.js");

beforeEach(() => vi.resetAllMocks());

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

describe("account settings", () => {
  it("updates a valid display name", async () => {
    prisma.user.update.mockResolvedValue({
      id: 7,
      name: "Updated Name",
      email: "person@example.com",
      phoneNumber: "+14155550123",
    });
    const res = response();
    await auth.updateProfile(
      {
        user: { id: 7 },
        body: { name: " Updated Name ", phoneNumber: "+14155550123" },
      },
      res,
    );
    expect(res.body.user.name).toBe("Updated Name");
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { name: "Updated Name", phoneNumber: "+14155550123" },
      }),
    );
  });

  it("rejects phone numbers outside international E.164 format", async () => {
    await expect(
      auth.updateProfile(
        { user: { id: 7 }, body: { name: "Person", phoneNumber: "555-0100" } },
        response(),
      ),
    ).rejects.toMatchObject({ name: "ZodError" });
  });

  it("rejects an incorrect current password", async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 7,
      passwordHash: await bcrypt.hash("OldPass123!", 4),
    });
    const res = response();
    await auth.changePassword(
      {
        user: { id: 7 },
        body: { currentPassword: "WrongPass123!", newPassword: "NewPass123!" },
      },
      res,
    );
    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe("INVALID_PASSWORD");
  });

  it("rejects reusing the current password", async () => {
    const oldHash = await bcrypt.hash("SamePass123!", 4);
    prisma.user.findUnique.mockResolvedValue({ id: 7, passwordHash: oldHash });
    const res = response();
    await auth.changePassword(
      {
        user: { id: 7 },
        body: { currentPassword: "SamePass123!", newPassword: "SamePass123!" },
      },
      res,
    );
    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe("PASSWORD_REUSED");
  });
});
