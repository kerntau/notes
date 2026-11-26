'use client';

import { Box, Container, Group, Stack, Text, Title } from '@mantine/core';

export function PageShell({
  title,
  description,
  eyebrow,
  actions,
  fluid = false,
  children,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  fluid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Container size="100%" px={{ base: 'sm', md: 'lg' }} py="md" style={{ maxWidth: 1600 }}>
      <Stack gap="md">
        <Group justify="space-between" align="flex-end" gap="md" wrap="wrap">
          <Box style={{ minWidth: 0 }}>
            {eyebrow && (
              <Text size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.16em' }}>
                {eyebrow}
              </Text>
            )}
            <Title order={1} size="h1" mt={eyebrow ? 4 : 0}>{title}</Title>
            {description && (
              <Text size="sm" c="dimmed" mt={6} maw={900} style={{ lineHeight: 1.65 }}>
                {description}
              </Text>
            )}
          </Box>
          {actions && <Group gap="xs">{actions}</Group>}
        </Group>
        {children}
      </Stack>
    </Container>
  );
}
