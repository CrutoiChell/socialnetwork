'use client'

import { useState } from 'react'
import { Stack, Text, Progress, Group, UnstyledButton } from '@mantine/core'
import { CheckCircle2 } from 'lucide-react'
import { useVotePollMutation, type Poll } from '@/store/api'
import styles from './PollWidget.module.scss'

interface PollWidgetProps {
  postId: number
  poll: Poll
  onPollChange?: (poll: Poll) => void
}

export function PollWidget({ postId, poll, onPollChange }: PollWidgetProps) {
  const [votePoll, { isLoading }] = useVotePollMutation()
  const [localPoll, setLocalPoll] = useState<Poll>(poll)

  const totalVotes = localPoll.totalVotes ?? 0
  const myVote = localPoll.myVote ?? null
  const hasVoted = myVote !== null

  const handleVote = async (optionIndex: number) => {
    if (isLoading) return
    if (hasVoted && !localPoll.allowChangeVote) return
    if (hasVoted && myVote === optionIndex) return

    // Оптимистичное обновление
    const prevVotes = [...localPoll.votes]
    const newVotes = [...localPoll.votes]
    if (myVote !== null && myVote !== optionIndex) {
      newVotes[myVote] = Math.max(0, newVotes[myVote] - 1)
    }
    newVotes[optionIndex] = (newVotes[optionIndex] ?? 0) + 1
    const newTotal = myVote !== null ? totalVotes : totalVotes + 1
    const optimistic: Poll = {
      ...localPoll,
      votes: newVotes,
      totalVotes: newTotal,
      myVote: optionIndex,
    }
    setLocalPoll(optimistic)
    onPollChange?.(optimistic)

    try {
      await votePoll({ postId, optionIndex }).unwrap()
    } catch {
      // Откат
      const reverted: Poll = { ...localPoll, votes: prevVotes }
      setLocalPoll(reverted)
      onPollChange?.(reverted)
    }
  }

  return (
    <Stack gap="xs" className={styles.pollWrap}>
      <Text size="sm" fw={700} className={styles.question}>
        {localPoll.question}
      </Text>
      {localPoll.options.map((opt, i) => {
        const count = localPoll.votes[i] ?? 0
        const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
        const isMine = myVote === i
        return (
          <UnstyledButton
            key={i}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handleVote(i)
            }}
            disabled={isLoading || (hasVoted && !localPoll.allowChangeVote)}
            className={`${styles.option} ${isMine ? styles.optionMine : ''} ${
              hasVoted ? styles.optionVoted : ''
            }`}
          >
            <Group justify="space-between" gap="xs" wrap="nowrap">
              <Group gap={6} wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                {isMine && <CheckCircle2 size={14} className={styles.checkIcon} />}
                <Text size="sm" truncate>{opt}</Text>
              </Group>
              {hasVoted && (
                <Text size="xs" c="dimmed">
                  {percent}% · {count}
                </Text>
              )}
            </Group>
            {hasVoted && (
              <Progress
                value={percent}
                size="xs"
                radius="xl"
                color={isMine ? 'cyan' : 'gray'}
                mt={4}
              />
            )}
          </UnstyledButton>
        )
      })}
      <Text size="xs" c="dimmed" mt={4}>
        Всего голосов: {totalVotes}
        {localPoll.allowChangeVote && hasVoted && ' · можно изменить выбор'}
      </Text>
    </Stack>
  )
}
