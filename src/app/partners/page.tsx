import { Container, Paper, Title, Text } from '@mantine/core'

export default function PartnersPage() {
  return (
    <Container size="md" py="xl">
      <Paper p="xl" radius="xl" style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <Title order={1} mb="md">Партнёры</Title>
        <Text c="dimmed">Скоро здесь появится список партнёров проекта.</Text>
      </Paper>
    </Container>
  )
}
