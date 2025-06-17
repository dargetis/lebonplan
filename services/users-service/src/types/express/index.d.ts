type RequestWithUser = Request & {
  user: { id: number; email: string; roles: string[] };
};
