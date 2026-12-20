import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRestaurant, mockCache } = vi.hoisted(() => ({
  mockRestaurant: {
    findById: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
  },
  mockCache: {
    cacheGet: vi.fn(),
    cacheSet: vi.fn(),
    invalidateRestaurantCache: vi.fn(),
    CACHE_TTL: { restaurant: 300, restaurantSearch: 60 },
  },
}));

vi.mock("../src/models/restaurant", () => ({ default: mockRestaurant }));
vi.mock("../src/utils/cache", () => mockCache);

import RestaurantController from "../src/controllers/RestaurantController";

const createRes = () => {
  const res: any = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
};

const mockQueryChain = (rows: unknown[]) => {
  const chain: any = {};
  chain.sort = vi.fn(() => chain);
  chain.skip = vi.fn(() => chain);
  chain.limit = vi.fn(() => chain);
  chain.lean = vi.fn(async () => rows);
  return chain;
};

beforeEach(() => {
  vi.clearAllMocks();
  mockCache.cacheGet.mockResolvedValue(null);
  mockCache.cacheSet.mockResolvedValue(undefined);
});

describe("getRestaurant", () => {
  it("serves a cached restaurant without querying MongoDB", async () => {
    const cached = { _id: "r1", restaurantName: "Mama's Kitchen" };
    mockCache.cacheGet.mockResolvedValue(cached);

    const req: any = { params: { restaurantId: "r1" } };
    const res = createRes();

    await RestaurantController.getRestaurant(req, res);

    expect(mockCache.cacheGet).toHaveBeenCalledWith("restaurant:detail:r1");
    expect(mockRestaurant.findById).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(cached);
  });

  it("loads from MongoDB on a miss and populates the cache", async () => {
    const restaurant = { _id: "r1", restaurantName: "Mama's Kitchen", city: "Lagos" };
    mockRestaurant.findById.mockResolvedValue(restaurant);

    const req: any = { params: { restaurantId: "r1" } };
    const res = createRes();

    await RestaurantController.getRestaurant(req, res);

    expect(mockRestaurant.findById).toHaveBeenCalledWith("r1");
    expect(mockCache.cacheSet).toHaveBeenCalledWith(
      "restaurant:detail:r1",
      restaurant,
      mockCache.CACHE_TTL.restaurant
    );
    expect(res.json).toHaveBeenCalledWith(restaurant);
  });

  it("returns 404 and does not cache when the restaurant does not exist", async () => {
    mockRestaurant.findById.mockResolvedValue(null);

    const req: any = { params: { restaurantId: "missing" } };
    const res = createRes();

    await RestaurantController.getRestaurant(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Restaurant not found" });
    expect(mockCache.cacheSet).not.toHaveBeenCalled();
  });
});

describe("searchRestaurants", () => {
  it("returns cached search results without querying MongoDB", async () => {
    const cached = { data: [{ _id: "r1" }], pagination: { total: 1, page: 1, pages: 1 } };
    mockCache.cacheGet.mockResolvedValue(cached);

    const req: any = { params: { city: "Lagos" }, query: {} };
    const res = createRes();

    await RestaurantController.searchRestaurants(req, res);

    expect(mockCache.cacheGet).toHaveBeenCalledWith(
      "restaurant:search:Lagos:::lastUpdated:1"
    );
    expect(mockRestaurant.countDocuments).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(cached);
  });

  it("queries MongoDB and caches paginated results on a miss", async () => {
    const row = { _id: "r1", restaurantName: "Mama's Kitchen" };
    mockRestaurant.countDocuments.mockResolvedValueOnce(3).mockResolvedValueOnce(3);
    const chain = mockQueryChain([row]);
    mockRestaurant.find.mockReturnValue(chain);

    const req: any = {
      params: { city: "Lagos" },
      query: {
        searchQuery: "rice",
        selectedCuisines: "nigerian,rice",
        sortOption: "deliveryPrice",
        page: "2",
      },
    };
    const res = createRes();

    await RestaurantController.searchRestaurants(req, res);

    const expectedKey =
      "restaurant:search:Lagos:rice:nigerian%2Crice:deliveryPrice:2";
    expect(mockRestaurant.find).toHaveBeenCalledTimes(1);
    expect(chain.skip).toHaveBeenCalledWith(10);
    expect(chain.limit).toHaveBeenCalledWith(10);
    expect(mockCache.cacheSet).toHaveBeenCalledWith(
      expectedKey,
      { data: [row], pagination: { total: 3, page: 2, pages: 1 } },
      mockCache.CACHE_TTL.restaurantSearch
    );
    expect(res.json).toHaveBeenCalledWith({
      data: [row],
      pagination: { total: 3, page: 2, pages: 1 },
    });
  });

  it("falls back to lastUpdated when an unsupported sort field is supplied", async () => {
    const row = { _id: "r1" };
    mockRestaurant.countDocuments.mockResolvedValueOnce(1).mockResolvedValueOnce(1);
    const chain = mockQueryChain([row]);
    mockRestaurant.find.mockReturnValue(chain);

    const req: any = {
      params: { city: "Lagos" },
      query: { sortOption: "menuItems; process.exit()" },
    };
    const res = createRes();

    await RestaurantController.searchRestaurants(req, res);

    expect(chain.sort).toHaveBeenCalledWith({ lastUpdated: 1 });
  });

  it("returns 404 when no restaurants exist in the city and skips caching", async () => {
    mockRestaurant.countDocuments.mockResolvedValueOnce(0);

    const req: any = { params: { city: "Nowhere" }, query: {} };
    const res = createRes();

    await RestaurantController.searchRestaurants(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(mockRestaurant.find).not.toHaveBeenCalled();
    expect(mockCache.cacheSet).not.toHaveBeenCalled();
  });
});
