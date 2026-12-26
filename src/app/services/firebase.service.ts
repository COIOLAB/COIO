import { Injectable } from '@angular/core';
import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  Firestore, getFirestore, collection, getDocs, doc, getDoc
} from 'firebase/firestore';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private readonly app: FirebaseApp;
  readonly db: Firestore;

  constructor() {
    this.app = initializeApp(environment.firebase);
    this.db = getFirestore(this.app, 'default');
  }

  /** Read a public catalog collection (e.g. products) from Firestore. */
  async getCollection<T>(collectionName: string): Promise<T[]> {
    const snapshot = await getDocs(collection(this.db, collectionName));
    return snapshot.docs.map(item => ({ id: item.id, ...item.data() } as T));
  }

  /** Fetch one document by collection and ID. */
  async getDocument<T>(collectionName: string, id: string): Promise<T | null> {
    const snapshot = await getDoc(doc(this.db, collectionName, id));
    return snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as T) : null;
  }

}
