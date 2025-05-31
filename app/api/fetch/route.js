import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET(request) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const formType = searchParams.get('formType');
    
    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("study-arena");
    
    // Get the appropriate collection based on formType
    let collection;
    switch (formType) {
      case 'hire':
        collection = db.collection("hire-requests");
        break;
      case 'apply':
        collection = db.collection("tutor-applications");
        break;
      case 'feedback':
        collection = db.collection("contact-messages");
        break;
      default:
        return NextResponse.json(
          { error: "Invalid form type" },
          { status: 400 }
        );
    }
    
    // Fetch all documents from the collection
    const data = await collection.find({}).sort({ dateAdded: -1 }).toArray();
    
    // Convert MongoDB ObjectId to string for JSON serialization
    const serializedData = data.map(item => ({
      ...item,
      _id: item._id.toString()
    }));
    
    return NextResponse.json({ success: true, data: serializedData });
  } catch (error) {
    console.error("Error fetching data:", error);
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
