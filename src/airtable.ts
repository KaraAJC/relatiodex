import { AIRTABLE_BASE_ID } from "./constants";

// A minimal Airtable Web API client. The personal access token is pasted once
// by the person and kept in their browser's local storage; it is never sent
// anywhere but api.airtable.com.

const API_ROOT = "https://api.airtable.com/v0";

const TOKEN_KEY = "airtableToken";

export const getToken = () : string | null => {
  if (typeof localStorage === "undefined") {
    return null;
  }
  return localStorage.getItem(TOKEN_KEY);
}

export const setToken = (token: string) : void => {
  localStorage.setItem(TOKEN_KEY, token.trim());
}

export const clearToken = () : void => {
  localStorage.removeItem(TOKEN_KEY);
}

export const hasToken = () : boolean => !!getToken();

const request = async (path: string, options: any = {}) : Promise<any> => {
  const response = await fetch(`${API_ROOT}/${AIRTABLE_BASE_ID}/${path}`, {
    ...options,
    headers: {
      "Authorization": `Bearer ${getToken()}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() : any => ({}));
    throw new Error(body?.error?.message || `Airtable request failed (${response.status})`);
  }

  return response.json();
}

export interface AirtableRecord {
  id: string,
  fields: any
}

export const listRelationships = () : Promise<AirtableRecord[]> => {
  return request("Relationships?sort[0][field]=Name")
    .then((data) => data.records);
}

export const getRelationship = (id: string) : Promise<AirtableRecord> => {
  return request(`Relationships/${id}`);
}

export const createRelationship = (name: string) : Promise<AirtableRecord> => {
  return request("Relationships", {
    method: "POST",
    body: JSON.stringify({ records: [{ fields: { Name: name } }] })
  }).then((data) => data.records[0]);
}

export const updateRelationship = (id: string, fields: any) : Promise<AirtableRecord> => {
  return request("Relationships", {
    method: "PATCH",
    body: JSON.stringify({ records: [{ id, fields }] })
  }).then((data) => data.records[0]);
}

export const listBoardsForRelationship = (relationshipId: string) : Promise<AirtableRecord[]> => {
  // filterByFormula compares a linked-record field to the linked records'
  // primary values, not their IDs, so a record-ID formula matches nothing.
  // The API does return record IDs for linked fields, so filter here instead.
  return request("Boards?sort[0][field]=Start date&sort[0][direction]=desc")
    .then((data) => data.records)
    .then((records) => records.filter(
      (record) => ((record.fields && record.fields.Relationship) || []).includes(relationshipId)
    ));
}

export const getBoard = (id: string) : Promise<AirtableRecord> => {
  return request(`Boards/${id}`);
}

export const createBoard = (fields: any) : Promise<AirtableRecord> => {
  return request("Boards", {
    method: "POST",
    body: JSON.stringify({ records: [{ fields }] })
  }).then((data) => data.records[0]);
}

export const updateBoard = (id: string, fields: any) : Promise<AirtableRecord> => {
  return request("Boards", {
    method: "PATCH",
    body: JSON.stringify({ records: [{ id, fields }] })
  }).then((data) => data.records[0]);
}
