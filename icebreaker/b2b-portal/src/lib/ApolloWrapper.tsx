"use client";

import { ApolloLink, HttpLink } from "@apollo/client";
import {
  ApolloNextAppProvider,
  NextSSRInMemoryCache,
  NextSSRApolloClient,
  SSRMultipartLink,
} from "@apollo/experimental-nextjs-app-support/ssr";
import { setContext } from '@apollo/client/link/context';

function makeClient() {
  const uri = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    ? "http://localhost:4000/graphql"
    : "https://api.sentaient.com/graphql";

  const httpLink = new HttpLink({
    uri,
  });

  const authLink = setContext((_, { headers }) => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("icebreaker_b2b_token") : null;
    const staffPin =
      typeof window !== "undefined" ? localStorage.getItem("icebreaker_staff_pin") : null;
    return {
      headers: {
        ...headers,
        authorization: token ? `Bearer ${token}` : "Bearer user-2",
        ...(staffPin ? { "x-staff-pin": staffPin } : {}),
      }
    };
  });

  return new NextSSRApolloClient({
    cache: new NextSSRInMemoryCache(),
    link:
      typeof window === "undefined"
        ? ApolloLink.from([
            new SSRMultipartLink({
              stripDefer: true,
            }),
            authLink.concat(httpLink),
          ])
        : authLink.concat(httpLink),
  });
}

export function ApolloWrapper({ children }: React.PropsWithChildren) {
  return (
    <ApolloNextAppProvider makeClient={makeClient}>
      {children}
    </ApolloNextAppProvider>
  );
}
