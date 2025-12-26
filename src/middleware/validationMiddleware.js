const Joi = require("joi");

// Validation schemas
const schemas = {
  // Log validation
  createLog: Joi.object({
    rfqNo: Joi.string().trim().required().messages({
      "any.required": "RFQ Number is required",
      "string.empty": "RFQ Number cannot be empty",
    }),
    salesMan: Joi.string().trim().required().messages({
      "any.required": "Sales Man is required",
      "string.empty": "Sales Man cannot be empty",
    }),
    noOfItems: Joi.number().min(0).optional().messages({
      "number.min": "Number of Items must be positive",
    }),
    customerName: Joi.string().trim().required().messages({
      "any.required": "Customer Name is required",
      "string.empty": "Customer Name cannot be empty",
    }),
    maker: Joi.string().trim().optional(),
    checker: Joi.string().trim().optional(),
    destination: Joi.string().valid("local", "export").required().messages({
      "any.required": "Destination is required",
      "any.only": "Destination must be either 'local' or 'export'",
    }),
    country: Joi.string().trim().optional(),
    receivedDate: Joi.date().optional(),
    holdDate: Joi.date().optional(),
    receivedHoldDate: Joi.date().optional(),
    releaseDate: Joi.date().optional(),
    situation: Joi.string().valid("Pending", "Hold", "Released", "Repending").optional(),
    notes: Joi.string().trim().optional(),
    rating: Joi.string().valid("major", "minor", "accurate").optional().messages({
      "any.only": "Rating must be one of: major, minor, accurate",
    }),
  }),

  updateLog: Joi.object({
    rfqNo: Joi.string().trim().optional(),
    salesMan: Joi.string().trim().optional(),
    noOfItems: Joi.number().min(0).optional().messages({
      "number.min": "Number of Items must be positive",
    }),
    customerName: Joi.string().trim().optional(),
    maker: Joi.string().trim().optional(),
    checker: Joi.string().trim().optional(),
    destination: Joi.string().valid("local", "export").optional(),
    country: Joi.string().trim().optional(),
    receivedDate: Joi.date().optional(),
    holdDate: Joi.date().optional(),
    receivedHoldDate: Joi.date().optional(),
    releaseDate: Joi.date().optional(),
    situation: Joi.string().valid("Pending", "Hold", "Released", "Repending").optional(),
    notes: Joi.string().trim().optional(),
    rating: Joi.string().valid("major", "minor", "accurate").optional().messages({
      "any.only": "Rating must be one of: major, minor, accurate",
    }),
  }).min(1),

  // User creation validation
  createUser: Joi.object({
    email: Joi.string().email().required().messages({
      "string.email": "Please provide a valid email",
      "any.required": "Email is required",
    }),
    password: Joi.string().min(6).required().messages({
      "string.min": "Password must be at least 6 characters",
      "any.required": "Password is required",
    }),
    passwordConfirm: Joi.string()
      .valid(Joi.ref("password"))
      .required()
      .messages({
        "any.only": "Passwords do not match",
        "any.required": "Password confirmation is required",
      }),
    phoneNumber: Joi.string()
      .pattern(/^[0-9+\-\s()]+$/)
      .required()
      .messages({
        "string.pattern.base": "Please provide a valid phone number",
        "any.required": "Phone number is required",
      }),
    firstName: Joi.string().trim().required().messages({
      "any.required": "First name is required",
      "string.empty": "First name cannot be empty",
    }),
    lastName: Joi.string().trim().required().messages({
      "any.required": "Last name is required",
      "string.empty": "Last name cannot be empty",
    }),
    role: Joi.string()
      .valid(
        "admin",
        "quality-operator",
        "quality-supervisor",
        "electrical-operator",
        "electrical-supervisor",
        "mechanical-operator",
        "mechanical-supervisor",
        "production-operator",
        "production-supervisor",
        "cleaning-operator",
        "cleaning-supervisor",
        "safety-operator",
        "safety-supervisor",
        "technical-office-manager",
        "technical-office-maker"
      )
      .default("quality-operator")
      .messages({
        "any.only":
          "Role must be one of: admin, quality-operator, quality-supervisor, electrical-operator, electrical-supervisor, mechanical-operator, mechanical-supervisor, production-operator, production-supervisor, cleaning-operator, cleaning-supervisor, safety-operator, safety-supervisor, technical-office-manager, technical-office-maker",
      }),
    sendEmail: Joi.boolean().default(false),
  }),

  // Login validation
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  // Machine validation
  createMachine: Joi.object({
    machineNumber: Joi.string().trim().required().messages({
      "any.required": "Machine number is required",
      "string.empty": "Machine number cannot be empty",
    }),
    machineName: Joi.string().trim().allow("").optional().messages({
      "string.empty": "Machine name cannot be empty string",
    }),
    targetKmPerShift: Joi.number().min(0).optional().messages({
      "number.min": "Target cannot be negative",
    }),
    machineImage: Joi.string().trim().allow("").optional().messages({
      "string.empty": "Machine image cannot be empty string",
    }),
  }),

  updateMachine: Joi.object({
    machineNumber: Joi.string().trim(),
    machineName: Joi.string().trim().allow("").optional(),
    targetKmPerShift: Joi.number().min(0),
    machineImage: Joi.string().trim().allow("").optional(),
  }).min(1),

  // Shift report validation
  createShiftReport: Joi.object({
    machineNumber: Joi.string().trim().uppercase().required().messages({
      "any.required": "Machine number is required",
      "string.empty": "Machine number cannot be empty",
    }),
    date: Joi.date().default(Date.now),
    runningTimeHours: Joi.object({
      hours: Joi.string().required().messages({
        "any.required": "Running time hours is required",
      }),
      minutes: Joi.string().default("0"),
    })
      .required()
      .messages({
        "any.required": "Running time is required",
      }),
    breakdownHours: Joi.object({
      hours: Joi.string().default("0"),
      minutes: Joi.string().default("0"),
    }).default({ hours: "0", minutes: "0" }),
    setupHours: Joi.object({
      hours: Joi.string().default("0"),
      minutes: Joi.string().default("0"),
    }).default({ hours: "0", minutes: "0" }),
    otherHours: Joi.object({
      hours: Joi.string().default("0"),
      minutes: Joi.string().default("0"),
    }).default({ hours: "0", minutes: "0" }),
    productivityKm: Joi.number().min(0).required().messages({
      "number.min": "Productivity cannot be negative",
      "any.required": "Productivity is required",
    }),
    targetKmPerShift: Joi.number().min(0).optional().messages({
      "number.min": "Target cannot be negative",
    }),
    shift: Joi.string().valid("A", "B", "C").required().messages({
      "any.required": "Shift is required",
      "any.only": "Shift must be one of: A, B, C",
    }),
  }).custom((value, helpers) => {
    // Helper function to convert hours/minutes to decimal
    const timeToDecimal = (timeObj) => {
      if (!timeObj) return 0;
      const hours = parseFloat(timeObj.hours) || 0;
      const minutes = parseFloat(timeObj.minutes) || 0;
      return hours + minutes / 60;
    };

    const totalHours =
      timeToDecimal(value.runningTimeHours) +
      timeToDecimal(value.breakdownHours) +
      timeToDecimal(value.setupHours) +
      timeToDecimal(value.otherHours);

    if (totalHours > 8) {
      return helpers.error("any.invalid", {
        message: "Total hours cannot exceed 8 hours per shift",
      });
    }

    // Validate individual time values
    const validateTime = (timeObj, fieldName) => {
      if (!timeObj) return null;
      const hours = parseFloat(timeObj.hours);
      const minutes = parseFloat(timeObj.minutes);
      if (isNaN(hours) || hours < 0) {
        return `${fieldName} hours must be a valid non-negative number`;
      }
      if (isNaN(minutes) || minutes < 0 || minutes >= 60) {
        return `${fieldName} minutes must be between 0 and 59`;
      }
      return null;
    };

    const errors = [
      validateTime(value.runningTimeHours, "Running time"),
      validateTime(value.breakdownHours, "Breakdown"),
      validateTime(value.setupHours, "Setup"),
      validateTime(value.otherHours, "Other"),
    ].filter((e) => e !== null);

    if (errors.length > 0) {
      return helpers.error("any.invalid", {
        message: errors.join("; "),
      });
    }

    return value;
  }),

  // Ticket validation
  createTicket: Joi.object({
    attachment: Joi.array().items(Joi.string().trim()).default([]).messages({
      "array.base": "Attachment must be an array of strings",
    }),
    cause: Joi.string().trim().required().messages({
      "any.required": "Cause is required",
      "string.empty": "Cause cannot be empty",
    }),
    machineNumber: Joi.string().trim().uppercase().optional().messages({
      "string.empty": "Machine number cannot be empty",
    }),
    type: Joi.string()
      .valid(
        "quality",
        "maintenance",
        "electrical",
        "mechanical",
        "cleaning",
        "safety",
        "other"
      )
      .required()
      .messages({
        "any.required": "Ticket type is required",
        "any.only":
          "Ticket type must be one of: quality, maintenance, electrical, mechanical, cleaning, safety, other",
      }),
    shift: Joi.string().valid("A", "B", "C").required().messages({
      "any.required": "Shift is required",
      "any.only": "Shift must be one of: A, B, C",
    }),
    date: Joi.date().default(Date.now),
  }),

  updateTicketStatus: Joi.object({
    status: Joi.string()
      .valid("pending", "in-progress", "closed")
      .required()
      .messages({
        "any.required": "Status is required",
        "any.only": "Status must be one of: pending, in-progress, closed",
      }),
  }),

  // Scrap validation
  createScrap: Joi.object({
    shift: Joi.string().valid("A", "B", "C").required().messages({
      "any.required": "Shift is required",
      "any.only": "Shift must be one of: A, B, C",
    }),
    weight: Joi.number().min(0).required().messages({
      "any.required": "Weight is required",
      "number.min": "Weight cannot be negative",
    }),
    type: Joi.string()
      .valid("pvc", "xlpe", "hffr")
      .required()
      .messages({
        "any.required": "Scrap type is required",
        "any.only": "Scrap type must be one of: pvc, xlpe, hffr",
      }),
    date: Joi.date().optional().default(Date.now),
    notes: Joi.string().trim().allow("").optional(),
  }),

  updateScrap: Joi.object({
    shift: Joi.string().valid("A", "B", "C").optional().messages({
      "any.only": "Shift must be one of: A, B, C",
    }),
    weight: Joi.number().min(0).optional().messages({
      "number.min": "Weight cannot be negative",
    }),
    type: Joi.string()
      .valid("pvc", "xlpe", "hffr")
      .optional()
      .messages({
        "any.only": "Scrap type must be one of: pvc, xlpe, hffr",
      }),
    date: Joi.date().optional(),
    notes: Joi.string().trim().allow("").optional(),
  }).min(1),

  // Guide validation
  createGuide: Joi.object({
    title: Joi.string().trim().required().messages({
      "any.required": "Title is required",
      "string.empty": "Title cannot be empty",
    }),
    description: Joi.string().trim().required().messages({
      "any.required": "Description is required",
      "string.empty": "Description cannot be empty",
    }),
    imageUrl: Joi.string().trim().allow("").optional(),
    link: Joi.string().trim().allow("").optional(),
    date: Joi.date().optional().default(Date.now),
  }),

  updateGuide: Joi.object({
    title: Joi.string().trim().optional().messages({
      "string.empty": "Title cannot be empty",
    }),
    description: Joi.string().trim().optional().messages({
      "string.empty": "Description cannot be empty",
    }),
    imageUrl: Joi.string().trim().allow("").optional(),
    link: Joi.string().trim().allow("").optional(),
    date: Joi.date().optional(),
  }).min(1),

  // Product Card validation
  createProductCard: Joi.object({
    orderNumber: Joi.string().trim().required().messages({
      "any.required": "Order number is required",
      "string.empty": "Order number cannot be empty",
    }),
    size: Joi.string().trim().required().messages({
      "any.required": "Size is required",
      "string.empty": "Size cannot be empty",
    }),
    receptionNumber: Joi.string().trim().required().messages({
      "any.required": "Reception number is required",
      "string.empty": "Reception number cannot be empty",
    }),
    receptionLength: Joi.string().trim().required().messages({
      "any.required": "Reception length is required",
      "string.empty": "Reception length cannot be empty",
    }),
    machine: Joi.string().trim().required().messages({
      "any.required": "Machine is required",
      "string.empty": "Machine cannot be empty",
    }),
    shift: Joi.string().valid("A", "B", "C").required().messages({
      "any.required": "Shift is required",
      "any.only": "Shift must be one of: A, B, C",
    }),
    notes: Joi.string().trim().allow("").optional(),
    qualityNotes: Joi.string().trim().allow("").optional(),
    operator: Joi.string().trim().required().messages({
      "any.required": "Operator is required",
      "string.empty": "Operator cannot be empty",
    }),
    connectorType: Joi.string().trim().allow("").optional(),
    nextStage: Joi.string().trim().allow("").optional(),
    emptySpoolWeight: Joi.string().trim().allow("").optional(),
    grossSpoolWeight: Joi.string().trim().allow("").optional(),
    netSpoolWeight: Joi.string().trim().allow("").optional(),
    date: Joi.date().optional().default(Date.now),
    remarks: Joi.string().valid("Accepted", "Refused").optional().messages({
      "any.only": "Remarks must be either 'Accepted' or 'Refused'",
    }),
  }),

  updateProductCard: Joi.object({
    orderNumber: Joi.string().trim().optional(),
    size: Joi.string().trim().optional(),
    receptionNumber: Joi.string().trim().optional(),
    receptionLength: Joi.string().trim().optional(),
    machine: Joi.string().trim().optional(),
    shift: Joi.string().valid("A", "B", "C").optional(),
    notes: Joi.string().trim().allow("").optional(),
    qualityNotes: Joi.string().trim().allow("").optional(),
    operator: Joi.string().trim().optional(),
    connectorType: Joi.string().trim().allow("").optional(),
    nextStage: Joi.string().trim().allow("").optional(),
    emptySpoolWeight: Joi.string().trim().allow("").optional(),
    grossSpoolWeight: Joi.string().trim().allow("").optional(),
    netSpoolWeight: Joi.string().trim().allow("").optional(),
    date: Joi.date().optional(),
    remarks: Joi.string().valid("Accepted", "Refused").optional().messages({
      "any.only": "Remarks must be either 'Accepted' or 'Refused'",
    }),
  }).min(1),

  // Hold Card validation
  createHoldCard: Joi.object({
    machine: Joi.string().trim().required().messages({
      "any.required": "Machine is required",
      "string.empty": "Machine cannot be empty",
    }),
    orderNumber: Joi.string().trim().required().messages({
      "any.required": "Order number is required",
      "string.empty": "Order number cannot be empty",
    }),
    shift: Joi.string().valid("A", "B", "C").required().messages({
      "any.required": "Shift is required",
      "any.only": "Shift must be one of: A, B, C",
    }),
    receptionNumber: Joi.string().trim().required().messages({
      "any.required": "Reception number is required",
      "string.empty": "Reception number cannot be empty",
    }),
    receptionLength: Joi.string().trim().required().messages({
      "any.required": "Reception length is required",
      "string.empty": "Reception length cannot be empty",
    }),
    holdCause: Joi.string().trim().required().messages({
      "any.required": "Hold cause is required",
      "string.empty": "Hold cause cannot be empty",
    }),
    producedBy: Joi.string().trim().required().messages({
      "any.required": "Producer name is required",
      "string.empty": "Producer name cannot be empty",
    }),
    date: Joi.date().optional().default(Date.now),
    remarks: Joi.string().valid("Accepted", "Refused").optional().messages({
      "any.only": "Remarks must be either 'Accepted' or 'Refused'",
    }),
  }),

  updateHoldCard: Joi.object({
    machine: Joi.string().trim().optional(),
    orderNumber: Joi.string().trim().optional(),
    shift: Joi.string().valid("A", "B", "C").optional(),
    receptionNumber: Joi.string().trim().optional(),
    receptionLength: Joi.string().trim().optional(),
    holdCause: Joi.string().trim().optional(),
    producedBy: Joi.string().trim().optional(),
    date: Joi.date().optional(),
    remarks: Joi.string().valid("Accepted", "Refused").optional().messages({
      "any.only": "Remarks must be either 'Accepted' or 'Refused'",
    }),
  }).min(1),

  // Deliver Card validation
  createDeliverCard: Joi.object({
    customerName: Joi.string().trim().required().messages({
      "any.required": "Customer name is required",
      "string.empty": "Customer name cannot be empty",
    }),
    lotNumber: Joi.string().trim().required().messages({
      "any.required": "Lot number is required",
      "string.empty": "Lot number cannot be empty",
    }),
    cableDescription: Joi.string().trim().required().messages({
      "any.required": "Cable description is required",
      "string.empty": "Cable description cannot be empty",
    }),
    ratedVoltage: Joi.string().trim().required().messages({
      "any.required": "Rated voltage is required",
      "string.empty": "Rated voltage cannot be empty",
    }),
    netWeight: Joi.string().trim().required().messages({
      "any.required": "Net weight is required",
      "string.empty": "Net weight cannot be empty",
    }),
    grossWeight: Joi.string().trim().required().messages({
      "any.required": "Gross weight is required",
      "string.empty": "Gross weight cannot be empty",
    }),
    size: Joi.string().trim().required().messages({
      "any.required": "Size is required",
      "string.empty": "Size cannot be empty",
    }),
    reelDimensions: Joi.string().trim().required().messages({
      "any.required": "Reel dimensions are required",
      "string.empty": "Reel dimensions cannot be empty",
    }),
    length: Joi.string().trim().required().messages({
      "any.required": "Length is required",
      "string.empty": "Length cannot be empty",
    }),
    drumNumber: Joi.string().trim().required().messages({
      "any.required": "Drum number is required",
      "string.empty": "Drum number cannot be empty",
    }),
    date: Joi.date().optional().default(Date.now),
  }),

  updateDeliverCard: Joi.object({
    customerName: Joi.string().trim().optional(),
    lotNumber: Joi.string().trim().optional(),
    cableDescription: Joi.string().trim().optional(),
    ratedVoltage: Joi.string().trim().optional(),
    netWeight: Joi.string().trim().allow("").optional(),
    grossWeight: Joi.string().trim().allow("").optional(),
    size: Joi.string().trim().optional(),
    reelDimensions: Joi.string().trim().optional(),
    length: Joi.string().trim().optional(),
    drumNumber: Joi.string().trim().optional(),
    date: Joi.date().optional(),
  }).min(1),

  // Dashboard query validation
  dashboardQuery: Joi.object({
    shift: Joi.string().valid("A", "B", "C").optional().messages({
      "any.only": "Shift must be one of: A, B, C",
    }),
    startDate: Joi.date().optional().messages({
      "date.base": "Start date must be a valid date",
    }),
    endDate: Joi.date().optional().messages({
      "date.base": "End date must be a valid date",
    }),
    machineId: Joi.string().trim().optional().messages({
      "string.empty": "Machine ID cannot be empty",
    }),
    userId: Joi.string().trim().optional().messages({
      "string.empty": "User ID cannot be empty",
    }),
    page: Joi.number().integer().min(1).default(1).messages({
      "number.min": "Page must be at least 1",
    }),
    limit: Joi.number().integer().min(1).max(100).default(10).messages({
      "number.min": "Limit must be at least 1",
      "number.max": "Limit cannot exceed 100",
    }),
    sortBy: Joi.string()
      .valid(
        "performance",
        "achievement",
        "availability",
        "count",
        "date",
        "name"
      )
      .default("performance")
      .messages({
        "any.only":
          "Sort by must be one of: performance, achievement, availability, count, date, name",
      }),
    order: Joi.string().valid("asc", "desc").default("desc").messages({
      "any.only": "Order must be one of: asc, desc",
    }),
  }).unknown(true),

  // SalesMan validation
  updateSalesMan: Joi.object({
    name: Joi.string().trim().optional().messages({
      "string.empty": "Name cannot be empty",
    }),
    phoneNumber: Joi.string()
      .pattern(/^[0-9+\-\s()]+$/)
      .optional()
      .messages({
        "string.pattern.base": "Please provide a valid phone number",
      }),
    email: Joi.string().email().optional().messages({
      "string.email": "Please provide a valid email",
    }),
  }).min(1),
};

// Validation middleware factory
const validate = (schemaName, validateSource = "body") => {
  return (req, res, next) => {
    const schema = schemas[schemaName];

    if (!schema) {
      return res.status(500).json({ message: "Validation schema not found" });
    }

    const dataToValidate = validateSource === "query" ? req.query : req.body;
    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
    });

    if (error) {
      const errors = error.details.map((detail) => detail.message);
      return res.status(400).json({ message: "Validation error", errors });
    }

    if (validateSource === "query") {
      req.query = value;
    } else {
      req.body = value;
    }

    next();
  };
};

module.exports = validate;
