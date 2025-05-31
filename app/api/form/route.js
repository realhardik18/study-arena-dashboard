import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

// Enable CORS for all responses
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // Use a specific domain in production
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Handle preflight OPTIONS request
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request) {
  try {
    const data = await request.json();
    const formData = data;

    const client = await clientPromise;
    const db = client.db('study-arena');

    let collection;
    let processedData = { ...formData, dateAdded: new Date() };

    // Detect form type by unique field existence
    if (formData['hire-name']) {
      collection = db.collection('hire-requests');
      processedData = {
        name: formData['hire-name'],
        email: formData['hire-email'],
        phone: formData['hire-phone'],
        subject: formData['hire-subject'],
        subjectOther: formData['hire-subject-other'],
        class: formData['hire-class'],
        classOther: formData['hire-class-other'],
        board: formData['hire-board'],
        boardOther: formData['hire-board-other'],
        genderPref: formData['hire-gender-pref'],
        experienceReq: formData['hire-experience-req'],
        qualificationPref: formData['hire-qualification-pref'],
        qualificationPrefOther: formData['hire-qualification-pref-other'],
        availability: formData['hire-availability'],
        dateAdded: new Date(),
      };
    } else if (formData['tutor-name']) {
      collection = db.collection('tutor-applications');
      // ...existing code for tutor-applications if needed...
    } else {
      collection = db.collection('contact-messages');
      processedData = {
        name: formData['name'],
        email: formData['email'],
        phone: formData['phone'],
        message: formData['message'],
        dateAdded: new Date(),
      };
    }

    const result = await collection.insertOne(processedData);

    if (result.acknowledged) {
      return NextResponse.json(
        {
          success: true,
          message: 'Form submission stored successfully',
          id: result.insertedId,
        },
        { headers: corsHeaders }
      );
    } else {
      throw new Error('Failed to insert document');
    }
  } catch (error) {
    console.error('Error storing form data:', error);
    return NextResponse.json(
      { error: 'Failed to store form submission' },
      { status: 500, headers: corsHeaders }
    );
  }
}
