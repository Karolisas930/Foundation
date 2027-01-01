// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), signUp: vi.fn(), upsert: vi.fn(), updateUser: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: mocks,
  from: () => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
    upsert: mocks.upsert,
  }),
} }));
vi.mock("@/integrations/supabase/config", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/components/shared/shared", () => ({ persistOnboardingProfile: vi.fn() }));
import { finalizeHandymanRegistration, type OnboardingProfileInput } from "./finalizeRegistration";
const input: OnboardingProfileInput = {
  firstName: "Jane", lastName: "Smith", businessName: "Smith Construction", businessEmail: "jane@example.com",
  mobilePhone: "+353123456789", streetAddress: "Pearse Street", houseNumber: "10", postalCode: "D02 X285",
  country: "IE", city: "Dublin", stateName: "Dublin", teamSize: 1, minProjectSize: 1000,
  bio: "", languages: ["en"], trades: ["Scaffolding"], radiusKm: 25, avatarDataUrl: null,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUser.mockResolvedValue({ data: { user: null } });
  mocks.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null });
  mocks.upsert.mockResolvedValue({ error: null });
  mocks.updateUser.mockResolvedValue({ error: null });
});
describe("onboarding country persistence", () => {
  it("keeps country in signup metadata while email confirmation is pending", async () => {
    await finalizeHandymanRegistration(input, "password123");
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({ options: expect.objectContaining({
      data: expect.objectContaining({ country: "IE", postal_code: "D02 X285" }),
    }) }));
  });
  it("saves country to an existing account profile", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "existing-user" } } });
    await finalizeHandymanRegistration(input, null);
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ country: "IE", postal_code: "D02 X285" }), { onConflict: "id" });
  });
});
