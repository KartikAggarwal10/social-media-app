import { connectDB } from "../../../lib/mongodb";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseUserId(value: unknown): number | null {
    if (typeof value !== "number" && typeof value !== "string") {
        return null;
    }

    const userId = Number(value);
    return Number.isSafeInteger(userId) && userId >= 0 ? userId : null;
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

        const userId = parseUserId(body.userId);
        const adminId = parseUserId(body.adminId);

        if (userId === null || adminId === null) {
            return Response.json(
                { success: false, error: "Valid userId and adminId are required" },
                { status: 400 }
            );
        }

        const db = await connectDB();

        const senderResult = await db.collection("users").updateOne(
            { userId },
            {
                $pull: { request_sent: adminId },
                $addToSet: { followed: adminId }
            }
        );

        const recipientResult = await db.collection("users").updateOne(
            { userId: adminId },
            {
                $pull: { request_came: userId },
                $addToSet: { followers: userId }
            }
        );

        if (senderResult.matchedCount !== 1 || recipientResult.matchedCount !== 1) {
            return Response.json(
                { success: false, error: "One or both users were not found" },
                { status: 404 }
            );
        }

        return Response.json({
            success: true,
            message: "Follow request accepted"
        });
    } catch (error: unknown) {
        console.error("accept_follow_request_mcp error:", error);

        return Response.json(
            { success: false, error: errorMessage(error) },
            { status: 500 }
        );
    }
}
