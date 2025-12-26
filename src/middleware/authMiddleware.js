const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verify JWT token
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(" ")[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from token
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};

// Admin authorization middleware
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.status(403).json({ message: "Access denied. Admin only." });
  }
};

// Operator authorization middleware
const operatorOnly = (req, res, next) => {
  if (req.user && req.user.role === "operator") {
    next();
  } else {
    res.status(403).json({ message: "Access denied. Operator only." });
  }
};

// Admin or Operator authorization middleware
const adminOrOperator = (req, res, next) => {
  if (req.user && (req.user.role === "admin" || req.user.role === "operator")) {
    next();
  } else {
    res.status(403).json({ message: "Access denied. Admin or Operator only." });
  }
};

module.exports = { protect, adminOnly, operatorOnly, adminOrOperator };
