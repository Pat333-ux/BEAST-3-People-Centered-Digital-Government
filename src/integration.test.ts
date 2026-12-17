
import test from "node:test";
import assert from "node:assert/strict";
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
} from "./middleware/authorization";

/**
 * Lightweight Express request/response mocks.
 */
function createMocks(actor?: AuthenticatedActor) {
  const req = {
    headers: {},
    params: {},
    body: {},
    actor
  } as unknown as Request;

  const responseState: {
    statusCode: number;
    body: unknown;
  } = {
    statusCode: 200,
    body: undefined
  };

  const res = {
    status(code: number) {
      responseState.statusCode = code;
      return this;
    },
    json(body: unknown) {
      responseState.body = body;
      return this;
    }
  } as unknown as Response;

  let nextCalled = false;

  const next: NextFunction = () => {
    nextCalled = true;
  };

  return {
    req,
    res,
    next,
    responseState,
    wasNextCalled: () => nextCalled
  };
}

const residentActor: AuthenticatedActor = {
  id: "user-100",
  roles: ["resident"],
  residentId: "resident-100",
  active: true
};

const agencyActor: AuthenticatedActor = {
  id: "user-200",
  roles: ["agency_worker"],
  agencyId: "agency-200",
  active: true
};

test("authentication rejects missing identity", async () => {
  const provider: AuthenticationProvider = {
    async authenticate() {
      return null;
    }
  };

  const middleware = createAuthenticate(provider);
  const mocks = createMocks();

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 401);
  assert.equal(mocks.wasNextCalled(), false);
});

test("authentication accepts an active verified actor", async () => {
  const provider: AuthenticationProvider = {
    async authenticate() {
      return residentActor;
    }
  };

  const middleware = createAuthenticate(provider);
  const mocks = createMocks();

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.req.actor?.id, "user-100");
  assert.equal(mocks.wasNextCalled(), true);
});

test("authentication rejects inactive actors", async () => {
  const provider: AuthenticationProvider = {
    async authenticate() {
      return {
        ...residentActor,
        active: false
      };
    }
  };

  const middleware = createAuthenticate(provider);
  const mocks = createMocks();

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 401);
  assert.equal(mocks.wasNextCalled(), false);
});

test("authorization rejects requests without an actor", () => {
  const mocks = createMocks();
  const middleware = authorize("case_worker");

  middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 401);
  assert.equal(mocks.wasNextCalled(), false);
});

test("authorization permits a matching role", () => {
  const mocks = createMocks(agencyActor);
  const middleware = authorize("agency_worker");

  middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.wasNextCalled(), true);
});

test("authorization rejects an unmatched role", () => {
  const mocks = createMocks(residentActor);
  const middleware = authorize("platform_admin");

  middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 403);
  assert.equal(mocks.wasNextCalled(), false);
});

test("agency access permits matching agency identity", async () => {
  const mocks = createMocks(agencyActor);

  const middleware = authorizeAgencyAccess(
    async () => "agency-200"
  );

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.wasNextCalled(), true);
});

test("agency access rejects another agency's resource", async () => {
  const mocks = createMocks(agencyActor);

  const middleware = authorizeAgencyAccess(
    async () => "agency-999"
  );

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 403);
  assert.equal(mocks.wasNextCalled(), false);
});

test("resident access permits the matching resident", async () => {
  const mocks = createMocks(residentActor);

  const middleware = authorizeResidentAccess(
    async () => "resident-100"
  );

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.wasNextCalled(), true);
});

test("resident access rejects another resident's record", async () => {
  const mocks = createMocks(residentActor);

  const middleware = authorizeResidentAccess(
    async () => "resident-999"
  );

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 403);
  assert.equal(mocks.wasNextCalled(), false);
});

test("agency access rejects resource lookup failures", async () => {
  const mocks = createMocks(agencyActor);

  const middleware = authorizeAgencyAccess(
    async () => {
      throw new Error("Repository unavailable");
    }
  );

  await middleware(
    mocks.req,
    mocks.res,
    mocks.next
  );

  assert.equal(mocks.responseState.statusCode, 500);
  assert.equal(mocks.wasNextCalled(), false);
});
