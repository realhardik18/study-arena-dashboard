import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function POST(request) {
  try {
    const data = await request.json();
    const { formType, ...formData } = data;
    
    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("study-arena");
    
    // Determine collection based on formType
    let collection;
    let processedData = { ...formData, dateAdded: new Date() };
    
    switch (parseInt(formType)) {
      case 0: // Hire a tutor
        collection = db.collection("hire-requests");
        break;
      case 1: // Apply as a tutor
        collection = db.collection("tutor-applications");
        break;
      case 2: // Contact us
        collection = db.collection("contact-messages");
        break;
      default:
        return NextResponse.json(
          { error: "Invalid form type" },
          { status: 400 }
        );
    }
    
    // Insert data into the appropriate collection
    const result = await collection.insertOne(processedData);
    
    if (result.acknowledged) {
      return NextResponse.json({
        success: true,
        message: "Form submission stored successfully",
        id: result.insertedId
      });
    } else {
      throw new Error("Failed to insert document");
    }
  } catch (error) {
    console.error("Error storing form data:", error);
    return NextResponse.json(
      { error: "Failed to store form submission" },
      { status: 500 }
    );
  }
}
