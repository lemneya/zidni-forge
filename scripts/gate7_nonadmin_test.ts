import { validateAdminAccess } from "../server/_core/auditExport";

async function testNonAdminDenial() {
  console.log("=== GATE 7 NON-ADMIN DENIAL TEST ===\n");
  
  // Test 1: Non-admin user
  console.log("--- Test 1: Non-admin user (fake_staff) ---");
  const result1 = await validateAdminAccess("fake_staff_user");
  console.log("Allowed:", result1.allowed);
  console.log("Reason:", result1.reason);
  
  // Test 2: Anonymous user
  console.log("\n--- Test 2: Anonymous user (empty openId) ---");
  const result2 = await validateAdminAccess("");
  console.log("Allowed:", result2.allowed);
  console.log("Reason:", result2.reason);
  
  // Test 3: Owner user
  console.log("\n--- Test 3: Owner user ---");
  const ownerOpenId = process.env.OWNER_OPEN_ID || "";
  const result3 = await validateAdminAccess(ownerOpenId);
  console.log("Allowed:", result3.allowed);
  console.log("Reason:", result3.reason || "Access granted");
  
  console.log("\n=== TEST COMPLETE ===");
}

testNonAdminDenial().catch(console.error);
