
import apiClient from "../apiClient";

export interface VaultFile {
  id: number;
  title: string;
  description: string | null;
  category: "INTERNSHIP" | "INTERVIEW" | "INTERNAL" | "OTHER";
  original_name: string;
  file_size: number;
  created_at: string;
  first_name: string;
  last_name: string;
}

export interface VaultAccess {
  can_view: boolean;
  can_edit: boolean;
  can_manage: boolean;
}

export interface VaultMember {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  can_view: boolean;
  can_edit: boolean;
}

export interface VaultAccessRequest {
  id: number;
  user_id?: number;
  requested_level: "VIEW" | "EDIT";
  status: "PENDING" | "APPROVED" | "REJECTED";
  message?: string | null;
  created_at: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
}

export interface VaultAudit {
  id: number;
  file_title: string;
  action: "VIEW" | "UPLOAD" | "DELETE";
  created_at: string;
  email: string;
  first_name: string;
  last_name: string;
}

class VaultService {
  async getMyRequests(): Promise<VaultAccessRequest[]> {
    const response = await apiClient.get("/vault/requests/mine/");
    return response.data;
  }

  async requestAccess(requested_level: "VIEW" | "EDIT", message = "") {
    const response = await apiClient.post("/vault/requests/", { requested_level, message });
    return response.data;
  }

  async getAccessRequests(): Promise<VaultAccessRequest[]> {
    const response = await apiClient.get("/vault/requests/");
    return response.data;
  }

  async reviewAccessRequest(id: number, decision: "APPROVE" | "REJECT") {
    const response = await apiClient.patch(`/vault/requests/${id}/`, { decision });
    return response.data;
  }

  async getAccess(): Promise<VaultAccess> {
    const response = await apiClient.get("/vault/access/");
    return response.data;
  }

  async getMembers(): Promise<VaultMember[]> {
    const response = await apiClient.get("/vault/members/");
    return response.data;
  }

  async grantAccessByEmail(email: string, can_view: boolean, can_edit: boolean) {
    const response = await apiClient.post("/vault/grant-email/", { email, can_view, can_edit });
    return response.data;
  }

  async updateMemberPermission(userId: number, can_view: boolean, can_edit: boolean) {
    const response = await apiClient.patch(`/vault/members/${userId}/`, { can_view, can_edit });
    return response.data;
  }

  async getFiles(): Promise<VaultFile[]> {
    const response = await apiClient.get("/vault/files/");
    return response.data;
  }

  async uploadFile(
  title: string,
  description: string,
  category: string,
  file: File
) {
  const data = new FormData();

  data.append("title", title);
  data.append("description", description);
  data.append("category", category);
  data.append("file", file);

  const response = await apiClient.post(
    "/vault/files/",
    data,
    {
      headers: {
        "Content-Type": undefined,
      },
    }
  );

  // A successful 2xx response means the backend accepted the upload.
  if (response.status >= 200 && response.status < 300) {
    return response.data;
  }

  throw new Error("The server did not confirm the upload.");
}

  async viewFile(id: number): Promise<Blob> {
    const response = await apiClient.get(
      `/vault/files/${id}/view/`,
      { responseType: "blob" }
    );

    return response.data;
  }

  async deleteFile(id: number) {
    return apiClient.delete(`/vault/files/${id}/`);
  }

  async getAuditLogs(): Promise<VaultAudit[]> {
    const response = await apiClient.get("/vault/audit/");
    return response.data;
  }
}

export default new VaultService();
