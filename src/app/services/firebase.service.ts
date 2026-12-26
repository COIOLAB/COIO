import { Injectable } from '@angular/core';
import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  Firestore, getFirestore, collection, getDocs, doc, getDoc,
  setDoc, deleteDoc, query, where, CollectionReference, DocumentData
} from 'firebase/firestore';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private readonly app: FirebaseApp;
  readonly db: Firestore;

  /** Current Firebase Authentication UID, or null until the customer signs in. */
  get currentUserUid(): string | null {
    return getAuth(this.app).currentUser?.uid ?? null;
  }

  constructor() {
    this.app = initializeApp(environment.firebase);
    this.db = getFirestore(this.app, 'default');
  }

  /** Read a public catalog collection (e.g. products) from Firestore. */
  async getCollection<T>(collectionName: string): Promise<T[]> {
    const snapshot = await getDocs(collection(this.db, collectionName));
    return snapshot.docs.map(item => ({ id: item.id, ...item.data() } as T));
  }

  /** Read only approved reviews; the query must satisfy the Firestore rules. */
  async getApprovedReviews<T>(): Promise<T[]> {
    const approvedQuery = query(collection(this.db, 'reviews'), where('approved', '==', true));
    const snapshot = await getDocs(approvedQuery);
    return snapshot.docs.map(item => ({ id: item.id, ...item.data() } as T));
  }

  /** Fetch one document by collection and ID. */
  async getDocument<T>(collectionName: string, id: string): Promise<T | null> {
    const snapshot = await getDoc(doc(this.db, collectionName, id));
    return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as T) : null;
  }

  /**
   * Write a document only where Firestore rules allow it.
   * Do not expose unrestricted writes to public users; use authenticated access
   * or a trusted Cloud Function for orders, pricing, inventory, and admin data.
   */
  async setDocument(collectionName: string, id: string, data: DocumentData): Promise<void> {
    await setDoc(doc(this.db, collectionName, id), data);
  }

  async deleteDocument(collectionName: string, id: string): Promise<void> {
    await deleteDoc(doc(this.db, collectionName, id));
  }
}
