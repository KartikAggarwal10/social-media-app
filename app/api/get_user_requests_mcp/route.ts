import { connectDB } from "../../../lib/mongodb";

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "Unexpected error";
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const rawUserId = searchParams.get("user");
        const userId = rawUserId === null ? NaN : Number(rawUserId);

        if (!Number.isSafeInteger(userId) || userId < 0) {
            return Response.json(
                { success: false, error: "A valid user ID is required" },
                { status: 400 }
            );
        }

        const db = await connectDB();
        const requests = await db.collection("users").findOne(
            { userId },
            {
                projection: {
                    request_came: 1,
                    _id: 0
                }
            }
        );

        return Response.json({
            success: true,
            result: requests
        });
    } catch (error: unknown) {
        console.error("get_user_requests_mcp error:", error);

        return Response.json(
            { success: false, error: errorMessage(error) },
            { status: 500 }
        );
    }
}
