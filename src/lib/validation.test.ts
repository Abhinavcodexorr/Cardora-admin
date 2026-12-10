import { describe, expect, it } from "vitest";
import {
  checkFile,
  customerSchema,
  humanizeMessage,
  loginSchema,
  validate,
  vehicleSchema,
} from "./validation";

const customer = { fullName: "Asha Rao", mobile: "+14165550100", email: "", address: "" };
const vehicle = {
  vin: "1hgcm82633a004352",
  year: "2024",
  make: "Honda",
  model: "Accord",
  trim: "",
  stockNumber: "",
  odometerAtDelivery: "",
  deliveryLocation: "",
  purchaseDate: "",
  deliveryDate: "",
};

describe("login", () => {
  it("asks for both fields", () => {
    expect(validate(loginSchema, { email: "", password: "" }).errors).toEqual({
      email: "Enter your email address.",
      password: "Enter your password.",
    });
  });
  it("rejects a malformed email", () => {
    expect(validate(loginSchema, { email: "abc", password: "x" }).errors?.email).toMatch(
      /valid email/,
    );
  });
});

describe("customer", () => {
  it("accepts the minimum (optional fields left empty)", () => {
    expect(validate(customerSchema, customer).errors).toBeUndefined();
  });
  it("cleans the phone number", () => {
    const { data } = validate(customerSchema, {
      ...customer,
      mobile: " +1 (416) 555-0100 ",
    });
    expect(data?.mobile).toBe("+14165550100");
  });
  it("gives one clear message per field", () => {
    const { errors } = validate(customerSchema, {
      fullName: " ",
      mobile: "12ab",
      email: "nope",
      address: "x",
    });
    expect(errors).toEqual({
      fullName: "Full name is required.",
      mobile: "Enter a valid mobile number with country code, like +14165550100.",
      email: "Enter a valid email address, like name@example.com.",
      address: "Address must be at least 5 characters.",
    });
  });
});

describe("vehicle", () => {
  it("accepts a valid vehicle and upper-cases the VIN", () => {
    const { data, errors } = validate(vehicleSchema, vehicle);
    expect(errors).toBeUndefined();
    expect(data?.vin).toBe("1HGCM82633A004352");
  });
  it("explains what is wrong with a VIN", () => {
    expect(validate(vehicleSchema, { ...vehicle, vin: "123" }).errors?.vin).toMatch(
      /exactly 17/,
    );
    expect(
      validate(vehicleSchema, { ...vehicle, vin: "1HGCM82633A00435O" }).errors?.vin,
    ).toMatch(/never I, O or Q/);
  });
  it("checks year, odometer and dates", () => {
    const { errors } = validate(vehicleSchema, {
      ...vehicle,
      year: "1979",
      odometerAtDelivery: "-5",
      purchaseDate: "2026-02-31",
    });
    expect(errors?.year).toMatch(/between 1980/);
    expect(errors?.odometerAtDelivery).toMatch(/whole number/);
    expect(errors?.purchaseDate).toBe("Enter a valid date.");
  });
  it("requires make and model", () => {
    const { errors } = validate(vehicleSchema, { ...vehicle, make: "", model: "" });
    expect(errors).toEqual({ make: "Make is required.", model: "Model is required." });
  });
});

describe("files", () => {
  const file = (type: string, size: number) =>
    new File([new Uint8Array(size)], "f", { type });
  it("accepts a PDF and rejects empty, wrong-type and oversize files", () => {
    expect(checkFile(file("application/pdf", 10))).toBeUndefined();
    expect(checkFile(null)).toMatch(/Choose a file/);
    expect(checkFile(file("text/plain", 10))).toMatch(/Only PDF/);
    expect(checkFile(file("image/png", 11 * 1024 * 1024))).toMatch(/limit is 10 MB/);
  });
});

describe("humanizeMessage", () => {
  it("replaces technical field names with labels", () => {
    expect(humanizeMessage("fullName", "fullName is required.")).toBe(
      "Full name is required.",
    );
    expect(humanizeMessage("mobile", "A record with this mobile already exists.")).toBe(
      "A record with this mobile number already exists.",
    );
    expect(humanizeMessage("vin", "A record with this vin already exists.")).toBe(
      "A record with this VIN already exists.",
    );
  });
});
