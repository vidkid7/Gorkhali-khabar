import { expect, it, vi } from "vitest";
import { articleUpdateSchema } from "@/lib/validations";
import { getYouTubeEmbedUrl, isFacebookReel } from "@/lib/reel-video";
import { normalizeHomepagePlacement, saveWithSlot } from "@/lib/top-stories";
import { POST } from "@/app/api/v1/articles/[id]/share-click/route";

const article = vi.hoisted(() => ({
  findFirst: vi.fn(), update: vi.fn(), updateManyAndReturn: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { article, $transaction: (run: (tx: unknown) => unknown) => run({ article }) },
}));

it("limits the homepage to two positions and ignores client-supplied counts", () => {
  expect(articleUpdateSchema.safeParse({ homepage_position: 3 }).success).toBe(false);
  expect(articleUpdateSchema.parse({ homepage_position: null, share_clicks: 999 })).toEqual({ homepage_position: null });
});

it("clears hidden pins, accepts legacy placements and preserves unrelated edits", () => {
  expect(articleUpdateSchema.safeParse({ show_on_homepage: "false" }).success).toBe(false);
  const hide = { show_on_homepage: false, homepage_position: 2 };
  normalizeHomepagePlacement(hide);
  expect(hide.homepage_position).toBeNull();
  const pin = { homepage_position: 1 };
  normalizeHomepagePlacement(pin);
  expect(pin).toMatchObject({ show_on_homepage: true });
  const edit = articleUpdateSchema.parse({ title: "Revised" });
  normalizeHomepagePlacement(edit);
  expect(edit).toEqual({ title: "Revised" });
});

it("drafts leave the active slot alone and published picks can swap", async () => {
  const save = vi.fn().mockResolvedValue({ id: "a" });
  await saveWithSlot({ status: "DRAFT", homepage_position: 2 }, save);
  expect(article.findFirst).not.toHaveBeenCalled();
  article.findFirst.mockResolvedValue({ id: "b" });
  await saveWithSlot({ status: "PUBLISHED", homepage_position: 2 }, save,
    { id: "a", status: "PUBLISHED", homepage_position: 1 });
  expect(article.update.mock.calls.map(([arg]) => arg.data.homepage_position)).toEqual([null, 1]);
});

it("counts one share click atomically only for public articles", async () => {
  const post = () => POST(new Request("https://example.test", { method: "POST", headers: { "Content-Type": "application/json" } }), { params: Promise.resolve({ id: "a" }) });
  article.updateManyAndReturn.mockResolvedValueOnce([{ share_clicks: 1 }]).mockResolvedValueOnce([]);
  expect(await (await post()).json()).toEqual({ share_clicks: 1 });
  expect(article.updateManyAndReturn.mock.calls[0][0]).toMatchObject({
    where: { id: "a", status: "PUBLISHED", published_at: { lte: expect.any(Date) } },
    data: { share_clicks: { increment: 1 } },
  });
  expect((await post()).status).toBe(404);
});

it("supports YouTube Shorts and leaves direct video files to the native player", () => {
  expect(getYouTubeEmbedUrl("https://youtube.com/shorts/abcdefghijk")).toBe("https://www.youtube.com/embed/abcdefghijk");
  expect(getYouTubeEmbedUrl("https://example.test/clip.mp4")).toBeNull();
});

it("opens Facebook share pages separately from playable video files", () => {
  expect(isFacebookReel("https://www.facebook.com/share/v/example/")).toBe(true);
  expect(isFacebookReel("https://facebook.com.example.org/reel/1")).toBe(false);
  expect(isFacebookReel("https://res.cloudinary.com/demo/video/upload/clip.mp4")).toBe(false);
});
