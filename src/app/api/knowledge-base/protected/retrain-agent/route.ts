import api from "@/app/api/axiosWrapper";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
try {

    const response = await api.post('/knowledge-base/confirm-upload');

    // const response = {
    //   status: 200,
    //   data: {
    //     success: true,
    //     message: "Retrain agent successfully"
    //   }
    // }

    return NextResponse.json(response.data);

    

} catch (error: any) {
    console.error('Error in URL upload:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process URLs' },
      { status: 500 }
    );
  }

}