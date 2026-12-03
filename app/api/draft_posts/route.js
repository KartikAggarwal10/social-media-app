import { connectDB } from "../../../lib/mongodb";

import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { postId, content, title, category, tags, cover } =
      await req.json();

    const db = await connectDB();

    const result = await db.collection("posts").updateOne(
      {
        $or: [
          { postId: postId },
          { postId: Number(postId) }
        ]
      },
      {
        $set: {
          content,
          title,
          category,
          cover,
          tags,
        },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Draft saved successfully",
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });

  } catch (error) {
    console.error("Draft save error:", error);

    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
