import { NextResponse } from "next/server";
import type { Document, Filter } from "mongodb";
import { connectDB } from "../../../lib/mongodb";

function parsePageValue(value: string | null, fallback: number): number | null {
    if (value === null) {
        return fallback;
    }

    if (!/^\d+$/.test(value)) {
        return null;
    }

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "Unexpected error";
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const parsedLimit = parsePageValue(searchParams.get("limit"), 10);
        const offset = parsePageValue(searchParams.get("offset"), 0);
        const category = searchParams.get("category");
        const author = searchParams.get("author");

        if (parsedLimit === null || offset === null) {
            return NextResponse.json(
                { success: false, error: "limit and offset must be non-negative integers" },
                { status: 400 }
            );
        }

        const limit = parsedLimit || 10;
        const authorId = author === null || author.trim() === "" ? null : Number(author);

        if (authorId === null || !Number.isSafeInteger(authorId) || authorId < 0) {
            return NextResponse.json(
                { success: false, error: "A valid author query parameter is required" },
                { status: 400 }
            );
        }

        const filter: Filter<Document> = {
            status: "published",
            userId: authorId
        };

        if (category) {
            filter.$or = [{ category }, { categories: category }];
        }

        const db = await connectDB();
        const posts = await db
            .collection("posts")
            .find(filter)
            .sort({ likes: -1 })
            .skip(offset)
            .limit(limit)
            .toArray();

        return NextResponse.json({
            success: true,
            data: posts
        });
    } catch (error: unknown) {
        console.error("get_posts_mcp error:", error);

        return NextResponse.json(
            {
                success: false,
                error: errorMessage(error)
            },
            { status: 500 }
        );
    }
}
