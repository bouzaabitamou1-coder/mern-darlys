import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { signToken, requireAuth, type AuthRequest } from "../middleware/auth.js";
import { toApiDoc } from "../utils/serialize.js";

const router = Router();

router.post("/bootstrap", async (req, res) => {
  try {
    console.log("Bootstrap request received:", { email: req.body.email });
    const { email, password, display_name } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });

    const hashedPassword = await bcrypt.hash(password, 10);

    // Update existing user or create new one
    let user = await User.findOne({ email: email.toLowerCase() });
    console.log("Found existing user?", !!user);
    if (user) {
      // Update existing user
      user.password = hashedPassword;
      user.display_name = display_name;
      user.roles = ["admin"];
      await user.save();
      console.log("User updated");
    } else {
      // Create new user
      user = await User.create({
        email: email.toLowerCase(),
        password: hashedPassword,
        display_name,
        roles: ["admin"],
      });
      console.log("User created");
    }

    const token = signToken(String(user._id));
    const u = toApiDoc(user.toObject() as Record<string, unknown>)!;
    res.json({
      token,
      user: { id: u.id, email: u.email, display_name: u.display_name },
      session: { access_token: token, user: { id: u.id, email: u.email } },
    });
  } catch (err: any) {
    console.error("Bootstrap error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });
    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = signToken(String(user._id));
    const u = toApiDoc(user.toObject() as Record<string, unknown>)!;
    res.json({
      token,
      user: { id: u.id, email: u.email, display_name: u.display_name },
      session: { access_token: token, user: { id: u.id, email: u.email } },
    });
  } catch (err: any) {
    console.error("Login error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.json({ success: true });
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const u = toApiDoc(req.user! as unknown as Record<string, unknown>)!;
  const roles = await User.findById(req.user!._id).select("roles");
  const isAdmin = roles?.roles?.includes("admin") ?? false;
  res.json({
    user: { id: u.id, email: u.email, display_name: u.display_name },
    session: { access_token: req.headers.authorization?.slice(7), user: { id: u.id, email: u.email } },
    isAdmin,
    roles: roles?.roles ?? [],
  });
});

export default router;
