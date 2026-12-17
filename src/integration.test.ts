
import { describe, it, expect, vi } from "vitest";
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  createAuthenticate,
  authorize,
  authorizeAgencyAccess,
  authorizeResidentAccess,
  type AuthenticatedActor,
  type AuthenticationProvider
} from "./middleware/authorization.js";

function createMocks(actor?: AuthenticatedActor) {
  const req = {
    headers: {},
    params: {},
    body: {},
    actor
  } as unknown as Request;

  const state = {
    statusCode: 200,
    body: undefined as unknown
  };

  const res = {
    status(code: number) {
      state.statusCode = code;
      return this;
    },
    json(body: unknown) {
      state.body = body;
      return this;
    }
  } as unknown as Response;

  const next = vi.fn() as unknown as NextFunction;

  return { req, res, state, next };
}

const resident: AuthenticatedActor = {
  id: "user-100",
  roles: ["resident"],
  residentId: "resident-100",
  active: true
};

const agencyWorker: AuthenticatedActor = {
  id: "user-200",
  roles: ["agency_worker"],
  agencyId: "agency-200",
  active: true
};

describe("BEAST 3.0 security integration", () => {
  it("rejects unauthenticated requests", async () => {
    const provider: AuthenticationProvider = {
      async authenticate() {
        return null;
      }
    };

    const middleware = createAuthenticate(provider);
    const mocks = createMocks();

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.state.statusCode).toBe(401);
    expect(mocks.next).not.toHaveBeenCalled();
  });

  it("accepts an active authenticated resident", async () => {
    const provider: AuthenticationProvider = {
      async authenticate() {
        return resident;
      }
    };

    const middleware = createAuthenticate(provider);
    const mocks = createMocks();

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.req.actor?.id).toBe("user-100");
    expect(mocks.next).toHaveBeenCalledOnce();
  });

  it("rejects inactive users", async () => {
    const provider: AuthenticationProvider = {
      async authenticate() {
        return { ...resident, active: false };
      }
    };

    const middleware = createAuthenticate(provider);
    const mocks = createMocks();

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.state.statusCode).toBe(401);
    expect(mocks.next).not.toHaveBeenCalled();
  });

  it("permits an authorized role", () => {
    const mocks = createMocks(agencyWorker);
    const middleware = authorize("agency_worker");

    middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.next).toHaveBeenCalledOnce();
  });

  it("rejects an unauthorized role", () => {
    const mocks = createMocks(resident);
    const middleware = authorize("platform_admin");

    middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.state.statusCode).toBe(403);
    expect(mocks.next).not.toHaveBeenCalled();
  });

  it("permits access to the matching agency", async () => {
    const mocks = createMocks(agencyWorker);

    const middleware = authorizeAgencyAccess(
      async () => "agency-200"
    );

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.next).toHaveBeenCalledOnce();
  });

  it("blocks access to another agency's records", async () => {
    const mocks = createMocks(agencyWorker);

    const middleware = authorizeAgencyAccess(
      async () => "agency-999"
    );

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.state.statusCode).toBe(403);
    expect(mocks.next).not.toHaveBeenCalled();
  });

  it("permits access to the matching resident record", async () => {
    const mocks = createMocks(resident);

    const middleware = authorizeResidentAccess(
      async () => "resident-100"
    );

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.next).toHaveBeenCalledOnce();
  });

  it("blocks access to another resident's record", async () => {
    const mocks = createMocks(resident);

    const middleware = authorizeResidentAccess(
      async () => "resident-999"
    );

    await middleware(mocks.req, mocks.res, mocks.next);

    expect(mocks.state.statusCode).toBe(403);
    expect(mocks.next).not.toHaveBeenCalled();
  });
});
