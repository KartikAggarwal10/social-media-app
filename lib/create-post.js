import { connectDB } from "./mongodb";

export async function createDraftPostForUser(userId, title) {
  const db = await connectDB();
  const postCount = await db.collection("posts").countDocuments();

  await db.collection("posts").insertOne({
    userId,
    title,
    createdAt: new Date(),
    postId: postCount,
    status: "draft",
    content: "",
    categories: "",
    tags: [],
    cover: "",
  });

  await db.collection("users").updateOne(
    { userId },
    { $push: { posts: postCount } }
  );

  return { postId: postCount };
}