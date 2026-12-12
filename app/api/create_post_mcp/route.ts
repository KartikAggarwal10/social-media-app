import {
    createPostAction,
    publishPostAction,
    saveDraftAction
} from "../../actions/posts";
import { createDraftPostForUser } from "../../../lib/create-post";
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "Unexpected error";
}

export async function POST(request: Request) {
    try {
        const body: unknown = await request.json();
        if (!isRecord(body)) {
            return Response.json(
                { success: false, error: "A JSON object is required" },
                { status: 400 }
            );
        }

        const userId = body.user_id;
        const title = body.title;
        const content = body.content ?? "";
        const category = body.category;
        const tags = body.tags ?? [];
        const cover = body.cover ?? "";
        const published = body.published ?? true;

        if (
            (typeof userId !== "string" && typeof userId !== "number") ||
            String(userId).trim() === "" ||
            typeof title !== "string" ||
            title.trim() === "" ||
            typeof category !== "string" ||
            category.trim() === "" ||
            typeof content !== "string" ||
            !Array.isArray(tags) ||
            !tags.every((tag): tag is string => typeof tag === "string") ||
            typeof cover !== "string" ||
            typeof published !== "boolean"
        ) {
            return Response.json(
                {
                    success: false,
                    error: "user_id, title, category and valid optional post fields are required"
                },
                { status: 400 }
            );
        }

        const numericUserId = Number(userId);
if (!Number.isSafeInteger(numericUserId)) {
    return Response.json(
        { success: false, error: "user_id must be a number" },
        { status: 400 }
    );
}

const post = await createDraftPostForUser(numericUserId, title);
        const postData = {
            postId: post.postId,
            content,
            title,
            category,
            tags,
            cover
        };

        if (published) {
            await publishPostAction(postData);
        } else {
            await saveDraftAction(postData);
        }

        return Response.json({
            success: true,
            postId: post.postId,
            published
        });
    } catch (error: unknown) {
        console.error("create_post_mcp error:", error);

        return Response.json(
            { success: false, error: errorMessage(error) },
            { status: 500 }
        );
    }
}
