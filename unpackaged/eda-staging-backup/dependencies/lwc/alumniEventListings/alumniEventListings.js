/**
 * Created by nguy0092 on 7/31/2026.
 */

import {LightningElement, wire} from 'lwc';
import userId from '@salesforce/user/Id';
import isGuest from '@salesforce/user/isGuest';
import CONTACTID from '@salesforce/schema/User.ContactId';
import {getRecord, getFieldValue} from "lightning/uiRecordApi";

export default class AlumniEventListings extends LightningElement {
    currentUserId = userId;
    isUserGuest = isGuest;
    currentUserContactId;
    userData;

    connectedCallback() {
        console.log('currentUserId:', this.currentUserId);
        console.log('isUserGuest:', this.isUserGuest);
    }

    // Use getRecord to fetch the full user profile data
    @wire(getRecord, { recordId: '$currentUserId', fields: [CONTACTID] })
    wiredUser({ error, data }) {
        if (data) {
            this.userData = data;
            console.log('currentUserId:', this.currentUserId);
            console.log('isUserGuest:', this.isUserGuest);
            console.log('userData:', this.userData);
            this.currentUserContactId = getFieldValue(data, CONTACTID);
            console.log('currentUserContactId:', this.currentUserContactId);
        } else if (error) {
            console.error('Error fetching user details', error);
        }
    }

    // get currentUserContactId() {
    //     return this.userData ? this.userData.fields.ContactId.value : '';
    // }
}