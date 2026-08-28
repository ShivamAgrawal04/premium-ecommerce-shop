export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateEnquiry(data: {
  name: string;
  phone: string;
  occasion: string;
  message: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.name.trim()) {
    errors.name = "Name is required";
  } else if (data.name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }

  if (!data.phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (!/^[+]?[\d\s-]{10,15}$/.test(data.phone.replace(/\s/g, ""))) {
    errors.phone = "Please enter a valid phone number";
  }

  if (!data.occasion) {
    errors.occasion = "Please select an occasion";
  }

  if (data.message && data.message.length > 500) {
    errors.message = "Message must be under 500 characters";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateAppointment(data: {
  name: string;
  phone: string;
  date: string;
  time: string;
  service: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.name.trim()) {
    errors.name = "Name is required";
  } else if (data.name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }

  if (!data.phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (!/^[+]?[\d\s-]{10,15}$/.test(data.phone.replace(/\s/g, ""))) {
    errors.phone = "Please enter a valid phone number";
  }

  if (!data.date) {
    errors.date = "Please select a date";
  }

  if (!data.time) {
    errors.time = "Please select a time";
  }

  if (!data.service) {
    errors.service = "Please select a service";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateLogin(data: {
  email: string;
  password: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.email.trim()) {
    errors.email = "Email is required";
  } else if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (!data.password) {
    errors.password = "Password is required";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegistration(data: {
  name: string;
  email: string;
  password: string;
}): ValidationResult {
  const result = validateLogin({ email: data.email, password: data.password });
  const errors = { ...result.errors };

  if (!data.name.trim()) {
    errors.name = "Name is required";
  } else if (data.name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }

  if (data.password && data.password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (
    data.password &&
    !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(data.password)
  ) {
    errors.password =
      "Use at least one uppercase letter, one lowercase letter, and one number";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validatePhone(phone: string): string {
  if (!phone.trim()) return "Phone number is required";
  if (!/^\+[1-9]\d{1,14}$/.test(phone.trim())) {
    return "Use international format, for example +919876543210";
  }
  return "";
}

export function validateOtp(code: string): string {
  if (!/^\d{6}$/.test(code.trim())) return "OTP must contain exactly 6 digits";
  return "";
}
