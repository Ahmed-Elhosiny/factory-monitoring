const Machine = require('../models/Machine');
const { AppError } = require('../middleware/errorMiddleware');

// @desc    Create machine
// @route   POST /api/machines
// @access  Private/Admin
const createMachine = async (req, res, next) => {
  const { machineNumber, machineName, targetKmPerShift, machineImage } = req.body;

  // Check if machine already exists
  const machineExists = await Machine.findOne({ machineNumber });

  if (machineExists) {
    return next(new AppError('Machine with this number already exists', 400));
  }

  const machine = await Machine.create({
    machineNumber,
    machineName,
    targetKmPerShift,
    machineImage,
  });

  res.status(201).json({
    success: true,
    message: 'Machine created successfully',
    machine,
  });
};

// @desc    Get all machines
// @route   GET /api/machines
// @access  Private
const getMachines = async (req, res) => {
  const machines = await Machine.find().sort({ machineNumber: 1 });

  res.status(200).json({
    success: true,
    count: machines.length,
    machines,
  });
};

// @desc    Get machine by ID
// @route   GET /api/machines/:id
// @access  Private
const getMachineById = async (req, res, next) => {
  const machine = await Machine.findById(req.params.id);

  if (!machine) {
    return next(new AppError('Machine not found', 404));
  }

  res.status(200).json({
    success: true,
    machine,
  });
};

// @desc    Update machine
// @route   PUT /api/machines/:id
// @access  Private/Admin
const updateMachine = async (req, res, next) => {
  const machine = await Machine.findById(req.params.id);

  if (!machine) {
    return next(new AppError('Machine not found', 404));
  }

  const updatedMachine = await Machine.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true,
    }
  );

  res.status(200).json({
    success: true,
    message: 'Machine updated successfully',
    machine: updatedMachine,
  });
};

// @desc    Delete machine
// @route   DELETE /api/machines/:id
// @access  Private/Admin
const deleteMachine = async (req, res, next) => {
  const machine = await Machine.findById(req.params.id);

  if (!machine) {
    return next(new AppError('Machine not found', 404));
  }

  await machine.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Machine deleted successfully',
  });
};

module.exports = {
  createMachine,
  getMachines,
  getMachineById,
  updateMachine,
  deleteMachine,
};
