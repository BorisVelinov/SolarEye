import passport from "passport";
import { NextFunction, Request, Response } from "express";
import { User, returningUserFields } from "../modules/users";
import { Users } from "../database";
import { parseUser } from "../database/parsers";

const isDebugAuthBypassEnabled = () =>
  process.env.DEBUG_AUTH_BYPASS === "true";

const getDebugUser = async (): Promise<User> => {
  const configuredUserId = Number(process.env.DEBUG_AUTH_USER_ID ?? "1");
  const fallbackUserId = Number.isFinite(configuredUserId) && configuredUserId > 0
    ? configuredUserId
    : 1;

  const userRaw =
    (await Users()
      .where({ id: fallbackUserId })
      .select(returningUserFields)
      .first()) ??
    (await Users().select(returningUserFields).first());

  if (!userRaw) {
    return {
      id: fallbackUserId,
      username: "debug-user",
      email: "debug@local.dev",
    };
  }

  return parseUser(userRaw);
};

const passportCallback =
  (
    req: Request,
    res: Response,
    next: NextFunction,
    unauthorizedMessage = "Unauthorized"
  ) =>
  (err: Error, user: User | null) => {
    if (err) {
      return res.status(500).json({ message: "Internal server error" });
    }

    if (!user) {
      return res.status(401).json({ message: unauthorizedMessage });
    }
    req.user = user;

    next();
  };

const local = (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const unauthorizedMessage = "Incorrect email or password";
  passport.authenticate(
    "local",
    passportCallback(req, res, next, unauthorizedMessage)
  )(req, res, next);
};

const jwt = async (req: Request, res: Response, next: NextFunction) => {
  if (isDebugAuthBypassEnabled()) {
    req.user = await getDebugUser();
    return next();
  }

  passport.authenticate("jwt", passportCallback(req, res, next))(
    req,
    res,
    next
  );
};

const jwtRefresh = (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate("jwt-refresh", passportCallback(req, res, next))(
    req,
    res,
    next
  );
};

export const authMiddlewares = {
  local,
  jwt,
  "jwt-refresh": jwtRefresh,
};
export const authenticate = authMiddlewares.jwt;
