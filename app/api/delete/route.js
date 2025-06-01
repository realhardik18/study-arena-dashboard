import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(request) {
  try {
    const { _id, formType } = await request.json();
    if (!_id || !formType) {
      return NextResponse.json({ error: 'Missing _id or formType' }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db('study-arena');
    let collection;
    switch (formType) {
      case 'hire':
        collection = db.collection('hire-requests');
        break;
      case 'apply':
        collection = db.collection('tutor-applications');
        break;
      case 'feedback':
        collection = db.collection('contact-messages');
        break;
      default:
        return NextResponse.json({ error: 'Invalid formType' }, { status: 400 });
    }

    const result = await collection.deleteOne({ _id: new ObjectId(_id) });
    if (result.deletedCount === 1) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
  } catch (err) {
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}
