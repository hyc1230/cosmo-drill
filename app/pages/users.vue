<template>
    <div class="border-solid border-8 border-amber-300 rounded-2xl max-w-md mx-auto my-8 p-8 shadow-lg bg-white transition-all duration-300 hover:shadow-xl">
        <h2 class="mb-2">更改用户名或密码</h2>
        <input type="text"
            v-model="loginName"
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all mb-2"
            placeholder="用户名"
        />
        <input type="password"
            v-model="loginPwd"
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all mb-2"
            placeholder="密码"
        />
        <input type="text"
            v-model="newName"
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all mb-2"
            placeholder="新用户名（留空不变）"
        />
        <input type="password"
            v-model="newPwd"
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all mb-2"
            placeholder="新密码（留空不变）"
        />
        <button
            v-if="!changeUserInfoIsPending" 
            @click="changeUserInfo()" 
            class="w-full bg-amber-500 hover:bg-amber-600 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2"
        >
            更改
        </button>
        <button 
            v-else
            class="w-full bg-gray-400 text-white font-medium py-3 px-4 rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
            disabled
        >
            <svg class="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            等待中
        </button>
        <p v-if="changeRes" class="mt-2">信息：{{ changeRes }}</p>
    </div>
    <div class="border-solid border-8 border-amber-300 rounded-2xl max-w-md mx-auto my-8 p-8 shadow-lg bg-white transition-all duration-300 hover:shadow-xl">
        <h2 class="mb-2">以用户名查询用户</h2>
        <input type="text"
            v-model="queryName"
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all mb-2"
            placeholder="用户名"
        />
        <button
            @click="usernameQuerySuspense"
            class="w-full bg-amber-500 hover:bg-amber-600 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2"
        >
            查询
        </button>
        <p class="mt-2">找到的用户：</p>
        <p v-if="foundUser">
            user.id: {{ foundUser.id }}
            <br />
            user.username: {{ foundUser.username }}
            <br />
            user.createdAt: {{ foundUser.createdAt }}
        </p>
        <p v-else>未找到用户</p>
    </div>
    <hr />
    <div v-for="user in usersList" class="mb-3">
        user.id: {{ user.id }}
        <br />
        user.username: {{ user.username }}
        <br />
        user.createdAt: {{ user.createdAt }}
    </div>
</template>

<script setup lang="ts">
    const loginName = ref(""), loginPwd = ref(""), newName = ref(""), newPwd = ref("");
    const changeRes = ref("");

    const queryName = ref("");

    const queryClient = useQueryClient()
    import { useQuery,useMutation, useQueryClient } from '@tanstack/vue-query'
    const { $trpc } = useNuxtApp()
    const registerUser = reactive({
        username:'',
        password:''
    })
    const loginUser = reactive({
        username:'',
        password:''
    })

    const { mutate:registerMutation,isPending:registerIsPending } = useMutation({
    mutationFn:async () => {
        const result = await $trpc.auth.register.mutate(registerUser)
        console.log(result)
        return result
    },
    onSuccess:() => {
        console.log('成功发送请求至后端')
        queryClient.invalidateQueries({queryKey:['users']})
    },
    onError:err => console.log('Error:',err)
    })

    const { mutate:loginMutation,isPending:loginIsPending } = useMutation({
    mutationFn:async () => {
        const result = await $trpc.auth.login.mutate(loginUser)
        console.log(result)
        return result
    },
    onSuccess:() => {
        console.log('成功发送请求至后端')
        queryClient.invalidateQueries({queryKey:['users']})
    },
    onError:err => console.log('Error:',err)
    })

    const { data:usersList,suspense:userQuerySuspense} = useQuery({
        queryKey:['users','list'],
        queryFn:() => $trpc.auth.getAll.query()
    })

    await userQuerySuspense()



    const { data:foundUser,suspense:usernameQuerySuspense } = useQuery({
        queryKey:['users','username'],
        queryFn:async () => {
            const u = await $trpc.auth.getUserByName.query({username: queryName.value})
            if (u.id > 0) {
                return u
            }
            return null
        },
    })

    const { mutate:changeUserInfo,isPending:changeUserInfoIsPending } = useMutation({
        mutationFn: async () => {
            if (!newName.value) {
                newName.value = loginName.value
            }
            if (!newPwd.value) {
                newPwd.value = loginPwd.value
            }
            const result = await $trpc.auth.changeUserInfo.mutate({username: loginName.value, password: loginPwd.value, newUsername: newName.value, newPassword: newPwd.value})
            console.log(result)
            return result
        },
        onSuccess: (response) => {
            console.log('成功发送请求至后端')
            queryClient.invalidateQueries({queryKey:['users']})
            changeRes.value = response.message
            console.log(changeRes)
        },
        onError: err => {
            console.log("Error:", err)
            changeRes.value = err.message
        }
    })
    

</script>